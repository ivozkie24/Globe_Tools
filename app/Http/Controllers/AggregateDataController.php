<?php

namespace App\Http\Controllers;

use App\Models\AggregateData;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AggregateDataController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $lastDbUpdate = AggregateData::max('updated_at');

        return view('welcome', compact('lastDbUpdate'));
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage using smart upsert.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'data' => 'required|array|min:1',
            'data.*.aggregate_date' => 'required|date_format:Y-m-d',
            'data.*.items' => 'required|array|min:1',
            'data.*.items.*.provider' => 'required|string|max:255',
            'data.*.items.*.sample_count' => 'required|integer',
            'data.*.items.*.technology' => 'required|string|max:255',
            'data.*.items.*.consistency' => 'required|numeric',
            'data.*.items.*.good_sample' => 'required|numeric',
            'data.*.items.*.bad_sample' => 'required|numeric',
        ]);

        $incomingByKey = [];

        foreach ($validated['data'] as $row) {
            foreach ($row['items'] as $item) {
                $key = $this->makeRecordKey(
                    $row['aggregate_date'],
                    $item['technology'],
                    $item['provider']
                );

                $incomingByKey[$key] = [
                    'aggregate_date' => $row['aggregate_date'],
                    'provider' => $item['provider'],
                    'sample_count' => (int) $item['sample_count'],
                    'technology' => $item['technology'],
                    'consistency' => (float) $item['consistency'],
                    'good_sample' => (float) $item['good_sample'],
                    'bad_sample' => (float) $item['bad_sample'],
                ];
            }
        }

        $dates = collect($incomingByKey)->pluck('aggregate_date')->unique()->values()->all();

        $existingByKey = AggregateData::withTrashed()
            ->where(function ($query) use ($dates) {
                foreach ($dates as $date) {
                    $query->orWhereDate('aggregate_date', $date);
                }
            })
            ->get()
            ->keyBy(fn (AggregateData $record) => $this->makeRecordKey(
                $record->aggregate_date->format('Y-m-d'),
                $record->technology,
                $record->provider
            ));

        $toInsert = [];
        $toUpdate = [];
        $insertedCount = 0;
        $updatedCount = 0;
        $unchangedCount = 0;

        foreach ($incomingByKey as $key => $row) {
            /** @var AggregateData|null $existing */
            $existing = $existingByKey->get($key);

            if ($existing === null) {
                $insertedCount++;
                $toInsert[] = $row;

                continue;
            }

            if ($existing->trashed() || $this->hasMetricChanges($existing, $row)) {
                $updatedCount++;
                $toUpdate[] = [
                    'record' => $existing,
                    'values' => $row,
                ];

                continue;
            }

            $unchangedCount++;
        }

        $storedModels = collect();

        DB::transaction(function () use ($toInsert, $toUpdate, &$storedModels) {
            foreach ($toInsert as $row) {
                $storedModels->push(AggregateData::create($row));
            }

            foreach ($toUpdate as $entry) {
                /** @var AggregateData $record */
                $record = $entry['record'];
                $values = $entry['values'];

                if ($record->trashed()) {
                    $record->restore();
                }

                $record->update([
                    'sample_count' => $values['sample_count'],
                    'consistency' => $values['consistency'],
                    'good_sample' => $values['good_sample'],
                    'bad_sample' => $values['bad_sample'],
                ]);

                $storedModels->push($record->fresh());
            }
        });

        $storedData = $storedModels->map(function (AggregateData $record) {
            $item = $record->toArray();
            $item['aggregate_date'] = $record->aggregate_date?->format('Y-m-d');

            return $item;
        })->values();

        $latestUpdate = AggregateData::max('updated_at');

        return response()->json([
            'status' => 200,
            'latestUpdate' => $latestUpdate,
            'inserted' => $insertedCount,
            'updated' => $updatedCount,
            'unchanged' => $unchangedCount,
            'data' => $storedData,
        ]);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }

    public function getUpdates(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'lastUpdate' => 'nullable|date',
            'date' => 'nullable|date',
        ]);

        $date = $validated['lastUpdate'] ?? $validated['date'] ?? null;

        $query = AggregateData::query();

        if (! empty($date)) {
            $query->where('updated_at', '>', $date);
        }

        $data = $query->orderBy('updated_at', 'asc')->get();
        $data = $data->map(function (AggregateData $el) {
            $item = $el->toArray();
            $item['aggregate_date'] = $el->aggregate_date?->format('Y-m-d');

            return $item;
        });

        $latestUpdate = AggregateData::max('updated_at');

        return response()->json([
            'success' => 200,
            'data' => $data,
            'latestDate' => $latestUpdate,
        ]);
    }

    private function makeRecordKey(string $date, string $technology, string $provider): string
    {
        return strtolower(trim($date).'|'.trim($technology).'|'.trim($provider));
    }

    /**
     * @param  array{sample_count: int, consistency: float, good_sample: float, bad_sample: float}  $incoming
     */
    private function hasMetricChanges(AggregateData $existing, array $incoming): bool
    {
        if ((int) $existing->sample_count !== $incoming['sample_count']) {
            return true;
        }

        if (abs((float) $existing->consistency - $incoming['consistency']) > 0.000001) {
            return true;
        }

        if (abs((float) $existing->good_sample - $incoming['good_sample']) > 0.000001) {
            return true;
        }

        return abs((float) $existing->bad_sample - $incoming['bad_sample']) > 0.000001;
    }
}

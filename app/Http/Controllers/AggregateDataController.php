<?php

namespace App\Http\Controllers;

use App\Models\AggregateData;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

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
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'data.*.aggregate_date' => 'required|date_format:Y-m-d',
            'data.*.items.*.provider'       => 'required|string|max:255',
            'data.*.items.*.sample_count'   => 'required|integer',
            'data.*.items.*.technology'   => 'required|string|max:255',
            'data.*.items.*.consistency'   => 'required|numeric',
            'data.*.items.*.good_sample'   => 'required|numeric',
            'data.*.items.*.bad_sample'   => 'required|numeric',
        ]);

        $flattenData = [];

        foreach($validated as $dateGroup) {
            foreach($dateGroup as $row) {
                foreach($row['items'] as $item) {
                    $flattenData[] = [
                        'aggregate_date' => $row['aggregate_date'],
                        'provider' => $item['provider'],
                        'sample_count' => $item['sample_count'],
                        'technology' => $item['technology'],
                        'consistency' => $item['consistency'],
                        'good_sample' => $item['good_sample'],
                        'bad_sample' => $item['bad_sample'],
                    ];
                }
            }
        }

        AggregateData::upsert(
            $flattenData,
            ['aggregate_date', 'technology', 'provider'],
            ['consistency', 'good_sample', 'bad_sample', 'sample_count']
        );

        $storedData = AggregateData::where(function ($query) use ($flattenData) {
            foreach ($flattenData as $row) {
                $query->orWhere(function ($q) use ($row) {
                    $q->where('aggregate_date', $row['aggregate_date'])
                    ->where('technology', $row['technology'])
                    ->where('provider', $row['provider']);
                });
            }
        })->get();

        foreach($storedData as $data) {
            $data['aggregate_date'] = $data['aggregate_date']?->format('Y-m-d');
        }

        $latestUpdate = AggregateData::max('updated_at');

        return response()->json([
            "status" => 200,
            "latestUpdate" => $latestUpdate,
            "data" => $storedData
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

    public function getUpdates(Request $request) {
        $validated = $request->validate([
            'date' => 'nullable|date'
        ]);

        $date = $validated['date'] ?? null;

        $query = AggregateData::query();

        if(!empty($date))
            $query->where('updated_at', '>', $date);

        $data = $query->orderBy('updated_at', 'asc')->get();
        $data = $data->map(function ($el) {
            $item = $el->toArray();
            $item['aggregate_date'] = $el->aggregate_date?->format('Y-m-d');
            return $item;
        });
        
        $latestUpdate = AggregateData::max('updated_at');

        return response()->json([
            'success' => 200,
            'data' => $data,
            'latestDate' => $latestUpdate
        ]);
    }
}

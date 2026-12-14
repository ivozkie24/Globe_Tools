<?php

use App\Models\AggregateData;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('smart upsert inserts new records, updates modified records, skips unchanged records, and preserves other data', function () {
    // Unrelated record on another date (must remain untouched)
    AggregateData::create([
        'aggregate_date' => '2026-11-01',
        'provider' => 'Globe',
        'technology' => 'lte',
        'sample_count' => 100,
        'consistency' => 90.0,
        'good_sample' => 90.0,
        'bad_sample' => 10.0,
    ]);

    // Existing record that will be modified
    $modifiedExisting = AggregateData::create([
        'aggregate_date' => '2026-11-02',
        'provider' => 'Globe',
        'technology' => 'lte',
        'sample_count' => 200,
        'consistency' => 80.0,
        'good_sample' => 160.0,
        'bad_sample' => 40.0,
    ]);

    // Existing record that will remain unchanged
    $unchangedExisting = AggregateData::create([
        'aggregate_date' => '2026-11-02',
        'provider' => 'Smart',
        'technology' => 'lte',
        'sample_count' => 150,
        'consistency' => 85.0,
        'good_sample' => 127.5,
        'bad_sample' => 22.5,
    ]);

    $response = $this->postJson('/upload/aggregate_data', [
        'data' => [
            [
                'aggregate_date' => '2026-11-02',
                'items' => [
                    [
                        'provider' => 'Globe',
                        'technology' => 'lte',
                        'sample_count' => 250,
                        'consistency' => 88.0,
                        'good_sample' => 220.0,
                        'bad_sample' => 30.0,
                    ],
                    [
                        'provider' => 'Smart',
                        'technology' => 'lte',
                        'sample_count' => 150,
                        'consistency' => 85.0,
                        'good_sample' => 127.5,
                        'bad_sample' => 22.5,
                    ],
                    [
                        'provider' => 'DITO',
                        'technology' => 'lte',
                        'sample_count' => 120,
                        'consistency' => 75.0,
                        'good_sample' => 90.0,
                        'bad_sample' => 30.0,
                    ],
                ],
            ],
        ],
    ]);

    $response->assertOk()
        ->assertJson([
            'status' => 200,
            'inserted' => 1,
            'updated' => 1,
            'unchanged' => 1,
        ]);

    expect(AggregateData::count())->toBe(4);
    expect($response->json('data'))->toHaveCount(2);

    $modifiedExisting->refresh();
    expect($modifiedExisting->sample_count)->toBe(250);
    expect((float) $modifiedExisting->consistency)->toBe(88.0);

    expect(AggregateData::whereDate('aggregate_date', '2026-11-01')->count())->toBe(1);
});

test('smart upsert restores soft deleted records without deleting existing rows', function () {
    $trashed = AggregateData::create([
        'aggregate_date' => '2026-11-03',
        'provider' => 'Globe',
        'technology' => '5g',
        'sample_count' => 100,
        'consistency' => 70.0,
        'good_sample' => 70.0,
        'bad_sample' => 30.0,
    ]);
    $trashed->delete();

    $response = $this->postJson('/upload/aggregate_data', [
        'data' => [
            [
                'aggregate_date' => '2026-11-03',
                'items' => [
                    [
                        'provider' => 'Globe',
                        'technology' => '5g',
                        'sample_count' => 140,
                        'consistency' => 90.0,
                        'good_sample' => 126.0,
                        'bad_sample' => 14.0,
                    ],
                ],
            ],
        ],
    ]);

    $response->assertOk()
        ->assertJson([
            'status' => 200,
            'inserted' => 0,
            'updated' => 1,
            'unchanged' => 0,
        ]);

    $restored = AggregateData::whereDate('aggregate_date', '2026-11-03')
        ->where('provider', 'Globe')
        ->where('technology', '5g')
        ->first();

    expect($restored)->not->toBeNull();
    expect($restored->sample_count)->toBe(140);
});

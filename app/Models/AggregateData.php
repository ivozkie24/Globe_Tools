<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class AggregateData extends Model
{
    use SoftDeletes;
    protected $fillable = [
        'provider',
        'aggregate_date',  
        'sample_count',
        'technology',
        'consistency',
        'good_sample',
        'bad_sample',
    ];

    protected function casts() {
        return [
            'aggregate_date' => 'date'
        ];
    }
}

<?php

use App\Http\Controllers\AggregateDataController;
use Illuminate\Support\Facades\Route;


Route::get('/', [AggregateDataController::class, 'index']);

Route::post('/get/updates', [AggregateDataController::class, 'getUpdates']);
Route::post('/upload/aggregate_data', [AggregateDataController::class, 'store'])->name('data.store');

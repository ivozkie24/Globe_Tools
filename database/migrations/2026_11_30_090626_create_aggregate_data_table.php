<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('aggregate_data', function (Blueprint $table) {
            $table->id();

            $table->string('provider');
            $table->date('aggregate_date')->index();
            $table->integer('sample_count');
            $table->string('technology');
            $table->float('consistency', 53);
            $table->float('good_sample', 53);
            $table->float('bad_sample', 53);

            $table->unique(
                ['aggregate_date', 'technology', 'provider']
            );

            $table->timestamps();
            $table->softDeletes(); 
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('aggregate_data');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Fix any negative values in numeric listing fields.
     * Rooms, bedrooms, bathrooms, floors cannot be negative.
     * Price and area cannot be negative either.
     */
    public function up(): void
    {
        // Set any negative integer counts to 0
        DB::table('listings')
            ->where('rooms', '<', 0)
            ->update(['rooms' => 0]);

        DB::table('listings')
            ->where('bedrooms', '<', 0)
            ->update(['bedrooms' => 0]);

        DB::table('listings')
            ->where('bathrooms', '<', 0)
            ->update(['bathrooms' => 0]);

        DB::table('listings')
            ->where('floors', '<', 0)
            ->update(['floors' => 0]);

        // Set any negative prices and areas to 0
        DB::table('listings')
            ->where('price', '<', 0)
            ->update(['price' => 0]);

        DB::table('listings')
            ->where('area', '<', 0)
            ->update(['area' => 0]);
    }

    public function down(): void
    {
        // This migration is a data fix — no meaningful rollback
    }
};

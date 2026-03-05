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
        Schema::table('listings', function (Blueprint $table) {
            $table->string('unit_number')->nullable()->after('parent_listing_id');
            $table->boolean('balcony')->default(false)->after('bathrooms');
            $table->boolean('furnished')->default(false)->after('balcony');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('listings', function (Blueprint $table) {
            $table->dropColumn(['unit_number', 'balcony', 'furnished']);
        });
    }
};

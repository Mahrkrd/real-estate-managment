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
        Schema::table('listing_types', function (Blueprint $table) {
            $table->boolean('is_subunit')->default(false)->after('is_active');
            $table->string('parent_type_slug')->nullable()->after('is_subunit');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('listing_types', function (Blueprint $table) {
            $table->dropColumn(['is_subunit', 'parent_type_slug']);
        });
    }
};

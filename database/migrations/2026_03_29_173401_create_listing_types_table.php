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
        Schema::create('listing_types', function (Blueprint $table) {
            $table->id();
            $table->string('name');              // Display name: "House", "Office", etc.
            $table->string('slug')->unique();    // URL-safe: "house", "office"
            $table->string('category')->default('residential'); // residential | commercial | land
            $table->string('icon')->nullable();  // Lucide icon name for UI
            $table->json('allowed_fields');      // Array of field names relevant to this type
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('listing_types');
    }
};

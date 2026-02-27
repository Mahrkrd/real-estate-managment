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
        Schema::create('listings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admin_id')->constrained('admins')->onDelete('cascade');
            $table->string('title');
            $table->text('description')->nullable();
            $table->decimal('price', 15, 2);
            $table->decimal('area', 12, 2);
            $table->string('city');
            $table->string('type'); // House, Land, Apartment, etc.
            $table->string('status'); // Sale, Rent
            $table->integer('rooms')->default(0);
            $table->integer('bedrooms')->default(0);
            $table->integer('bathrooms')->default(0);
            $table->integer('floors')->default(0);
            $table->integer('year_built')->nullable();
            $table->string('facing')->nullable();
            $table->string('area_number')->nullable();
            $table->string('owner_name');
            $table->string('owner_phone');
            $table->double('lat', 12, 8)->nullable();
            $table->double('lng', 12, 8)->nullable();
            $table->json('images')->nullable();
            $table->string('listing_status')->default('available'); // available, archived, sold
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('listings');
    }
};

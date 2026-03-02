<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('buildings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admin_id')->constrained('admins')->onDelete('cascade');
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('city');
            $table->string('country')->nullable();
            $table->string('district')->nullable();
            $table->string('full_address')->nullable();
            $table->string('area_number')->nullable();
            $table->integer('total_floors')->default(1);
            $table->integer('year_built')->nullable();
            $table->double('lat', 12, 8);
            $table->double('lng', 12, 8);
            $table->json('images')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('buildings');
    }
};

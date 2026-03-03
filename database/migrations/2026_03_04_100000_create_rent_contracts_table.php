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
        Schema::create('rent_contracts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contract_id')->constrained('contracts')->onDelete('cascade');

            // Rent-specific fields
            $table->string('rent_type')->nullable();          // monthly, yearly, etc.
            $table->decimal('monthly_rent', 15, 2)->nullable();
            $table->string('rent_currency')->nullable();      // USD, IQD, etc.
            $table->date('rent_start_date')->nullable();
            $table->date('rent_end_date')->nullable();
            $table->integer('rent_duration_months')->nullable();
            $table->decimal('deposit_amount', 15, 2)->nullable();
            $table->string('payment_method')->nullable();     // cash, transfer, etc.

            // Full form data preserved as JSON (same pattern as land_contracts.contract_data)
            $table->json('contract_data')->nullable();

            $table->timestamps();
        });

        // Add 'rent' to contract_type enum options and 'rented' to listing_status
        // Since MySQL doesn't support ALTER ENUM easily, we modify the column
        Schema::table('contracts', function (Blueprint $table) {
            $table->string('contract_type')->default('standard')->change();
            // contract_type is already a VARCHAR, so 'rent' will just work
        });

        // Add 'rented' listing_status option
        Schema::table('listings', function (Blueprint $table) {
            $table->string('listing_status')->default('available')->change();
            // listing_status is already a VARCHAR, so 'rented' will just work
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rent_contracts');
    }
};

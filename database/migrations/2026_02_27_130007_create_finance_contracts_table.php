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
        Schema::create('finance_contracts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contract_id')->constrained('contracts')->onDelete('cascade');
            $table->decimal('total_price', 15, 2);
            $table->decimal('down_payment', 15, 2);
            $table->decimal('remaining_balance', 15, 2);
            $table->integer('installment_count');
            $table->decimal('installment_amount', 15, 2);
            $table->string('payment_frequency')->default('monthly');
            $table->json('payment_schedule')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('finance_contracts');
    }
};

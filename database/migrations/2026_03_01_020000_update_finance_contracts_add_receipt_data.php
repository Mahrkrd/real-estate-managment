<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add receipt_data JSON column to finance_contracts.
     *
     * This allows the Step 2 financial receipt payload (received_from, total_amount,
     * cash_amount, remaining_amount, payment_purpose, etc.) to be stored as JSON
     * alongside the existing installment-based columns, which remain optional.
     */
    public function up(): void
    {
        Schema::table('finance_contracts', function (Blueprint $table) {
            // Make existing required columns nullable so Step 2 receipt doesn't break
            $table->decimal('total_price', 15, 2)->nullable()->default(null)->change();
            $table->decimal('down_payment', 15, 2)->nullable()->default(null)->change();
            $table->decimal('remaining_balance', 15, 2)->nullable()->default(null)->change();
            $table->integer('installment_count')->nullable()->default(null)->change();
            $table->decimal('installment_amount', 15, 2)->nullable()->default(null)->change();
            $table->string('payment_frequency')->nullable()->default(null)->change();

            // New JSON column that stores the full Step 2 receipt payload
            $table->json('receipt_data')->nullable()->after('payment_schedule');
        });
    }

    public function down(): void
    {
        Schema::table('finance_contracts', function (Blueprint $table) {
            $table->dropColumn('receipt_data');
            // Revert nullable changes
            $table->decimal('total_price', 15, 2)->nullable(false)->change();
            $table->decimal('down_payment', 15, 2)->nullable(false)->change();
            $table->decimal('remaining_balance', 15, 2)->nullable(false)->change();
            $table->integer('installment_count')->nullable(false)->change();
            $table->decimal('installment_amount', 15, 2)->nullable(false)->change();
            $table->string('payment_frequency')->nullable(false)->default('monthly')->change();
        });
    }
};

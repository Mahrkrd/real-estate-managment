<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('listing_sales_history', function (Blueprint $table) {
            $table->string('contract_number')->nullable()->after('sold_date');
            $table->string('transaction_type')->default('sale')->after('contract_number');
        });
    }

    public function down(): void
    {
        Schema::table('listing_sales_history', function (Blueprint $table) {
            $table->dropColumn(['contract_number', 'transaction_type']);
        });
    }
};

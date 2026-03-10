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
        Schema::table('land_contracts', function (Blueprint $table) {
            if (!Schema::hasColumn('land_contracts', 'contract_data')) {
                $table->json('contract_data')->nullable();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('land_contracts', function (Blueprint $table) {
            if (Schema::hasColumn('land_contracts', 'contract_data')) {
                $table->dropColumn('contract_data');
            }
        });
    }
};

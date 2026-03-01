<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('contracts', function (Blueprint $table) {
            // Ensure contract_number is unique at the database level if not already
            if (!$this->hasIndex('contracts', 'contracts_contract_number_unique')) {
                // Ensure the column is long enough and distinct
                $table->string('contract_number', 100)->unique()->change();
            }

            // Verify listing_id is NOT unique. If a unique index exists somehow, drop it.
            // (We check for common names Laravel might have assigned if it were unique)
            if ($this->hasIndex('contracts', 'contracts_listing_id_unique')) {
                $table->dropUnique('contracts_listing_id_unique');
            }
        });
    }

    public function down(): void
    {
        Schema::table('contracts', function (Blueprint $table) {
            if ($this->hasIndex('contracts', 'contracts_contract_number_unique')) {
                $table->dropUnique(['contract_number']);
            }
        });
    }

    private function hasIndex(string $table, string $index): bool
    {
        $indexes = \Illuminate\Support\Facades\DB::select("SHOW INDEX FROM `{$table}` WHERE Key_name = '{$index}'");
        return count($indexes) > 0;
    }
};

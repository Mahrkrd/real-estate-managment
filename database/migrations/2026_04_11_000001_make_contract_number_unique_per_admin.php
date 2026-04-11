<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Per-admin contract number isolation.
 *
 * Before: contract_number had a GLOBAL unique constraint → all admins
 *         shared a single numbering sequence.
 * After:  unique(admin_id, contract_number) → each admin has their own
 *         independent sequence starting from 1.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('contracts', function (Blueprint $table) {
            // Drop the old global unique constraint on contract_number
            if ($this->hasIndex('contracts', 'contracts_contract_number_unique')) {
                $table->dropUnique('contracts_contract_number_unique');
            }

            // Add composite unique: each admin has their own independent contract number sequence
            if (!$this->hasIndex('contracts', 'contracts_admin_contract_number_unique')) {
                $table->unique(['admin_id', 'contract_number'], 'contracts_admin_contract_number_unique');
            }
        });
    }

    public function down(): void
    {
        Schema::table('contracts', function (Blueprint $table) {
            if ($this->hasIndex('contracts', 'contracts_admin_contract_number_unique')) {
                $table->dropUnique('contracts_admin_contract_number_unique');
            }
            if (!$this->hasIndex('contracts', 'contracts_contract_number_unique')) {
                $table->unique(['contract_number'], 'contracts_contract_number_unique');
            }
        });
    }

    private function hasIndex(string $table, string $index): bool
    {
        $indexes = DB::select("SHOW INDEX FROM `{$table}` WHERE Key_name = ?", [$index]);
        return count($indexes) > 0;
    }
};

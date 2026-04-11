<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Renumber every admin's contracts so each admin's sequence starts at 1.
 *
 * For example:
 *   Before: maher's only contract = CNT-2026-00046 (wrong — used global counter)
 *   After:  maher's only contract = CNT-2026-00001 (correct — per-admin counter)
 *
 * Ahmad's contracts (CNT-2026-00001 … CNT-2026-00045) are already correct
 * and will not be changed.
 *
 * Also updates the embedded contractNumber field inside land_contracts.contract_data,
 * rent_contracts.contract_data and finance_contracts.receipt_data JSON columns.
 */
return new class extends Migration
{
    public function up(): void
    {
        // Get all distinct admins who have contracts
        $adminIds = DB::table('contracts')
            ->select('admin_id')
            ->distinct()
            ->pluck('admin_id');

        foreach ($adminIds as $adminId) {
            // Get this admin's contracts ordered by creation (ID = insertion order)
            $contracts = DB::table('contracts')
                ->where('admin_id', $adminId)
                ->orderBy('id')
                ->get(['id', 'contract_number']);

            $seq = 1;
            foreach ($contracts as $contract) {
                $year = $this->extractYear($contract->contract_number);
                if (!$year) {
                    // Not a CNT-YYYY-NNNNN format — skip
                    $seq++;
                    continue;
                }

                $newNumber = "CNT-{$year}-" . str_pad($seq, 5, '0', STR_PAD_LEFT);

                if ($newNumber !== $contract->contract_number) {
                    $oldNumber = $contract->contract_number;

                    // Update main contracts table
                    DB::table('contracts')
                        ->where('id', $contract->id)
                        ->update(['contract_number' => $newNumber]);

                    // Update embedded contractNumber in land_contracts.contract_data (JSON)
                    $this->updateJsonField('land_contracts', 'contract_data', $contract->id, $oldNumber, $newNumber);

                    // Update embedded contractNumber in rent_contracts.contract_data (JSON)
                    $this->updateJsonField('rent_contracts', 'contract_data', $contract->id, $oldNumber, $newNumber);

                    // Update embedded contractNumber in finance_contracts.receipt_data (JSON)
                    $this->updateJsonField('finance_contracts', 'receipt_data', $contract->id, $oldNumber, $newNumber);

                    echo "Admin {$adminId}: {$oldNumber} → {$newNumber}\n";
                }

                $seq++;
            }
        }
    }

    public function down(): void
    {
        // Irreversible — renumbering cannot be automatically reversed
    }

    /**
     * Extract the 4-digit year from a CNT-YYYY-NNNNN contract number.
     */
    private function extractYear(string $contractNumber): ?string
    {
        if (preg_match('/^CNT-(\d{4})-\d+$/', $contractNumber, $m)) {
            return $m[1];
        }
        return null;
    }

    /**
     * Update the embedded contractNumber inside a JSON column when the number changed.
     */
    private function updateJsonField(string $table, string $column, int $contractId, string $oldNumber, string $newNumber): void
    {
        try {
            $row = DB::table($table)->where('contract_id', $contractId)->first([$column]);
            if (!$row) {
                return;
            }

            $jsonValue = $row->{$column};
            if (empty($jsonValue)) {
                return;
            }

            $decoded = json_decode($jsonValue, true);
            if (!is_array($decoded)) {
                return;
            }

            $changed = false;
            if (isset($decoded['contractNumber']) && $decoded['contractNumber'] === $oldNumber) {
                $decoded['contractNumber'] = $newNumber;
                $changed = true;
            }

            if ($changed) {
                DB::table($table)
                    ->where('contract_id', $contractId)
                    ->update([$column => json_encode($decoded, JSON_UNESCAPED_UNICODE)]);
            }
        } catch (\Exception $e) {
            // Table may not exist — ignore
        }
    }
};

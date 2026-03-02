<?php

namespace App\Services;

use App\Models\Contract;
use App\Models\LandContract;
use App\Models\FinanceContract;
use Illuminate\Support\Facades\DB;

class ContractService
{
    /**
     * Create a contract with its related land or finance details.
     */
    public function createContract(array $data)
    {
        return DB::transaction(function () use ($data) {
            $contractData = $data;
            unset($contractData['land_details'], $contractData['finance_details']);

            $contract = Contract::create($contractData);

            if (isset($data['land_details']) && is_array($data['land_details'])) {
                $landData = $this->mapLandDetails($data['land_details']);
                $landData['contract_id'] = $contract->id;
                LandContract::create($landData);
            }

            if (isset($data['finance_details']) && is_array($data['finance_details'])) {
                $financeData = $this->mapFinanceDetails($data['finance_details']);
                $financeData['contract_id'] = $contract->id;
                FinanceContract::create($financeData);
            }

            // Automatically archive the listing when a contract is created
            if ($contract->listing_id) {
                \App\Models\Listing::where('id', $contract->listing_id)->update(['listing_status' => 'archived']);
            }

            return $contract->load(['landContract', 'financeContract']);
        });
    }

    /**
     * Update a contract and its related details.
     */
    public function updateContract($id, array $data)
    {
        return DB::transaction(function () use ($id, $data) {
            $contract = Contract::findOrFail($id);

            $contractData = $data;
            unset($contractData['land_details'], $contractData['finance_details']);

            $contract->update($contractData);

            if (isset($data['land_details']) && is_array($data['land_details'])) {
                $landData = $this->mapLandDetails($data['land_details']);
                $contract->landContract()->updateOrCreate(
                    ['contract_id' => $contract->id],
                    $landData
                );
            }

            if (isset($data['finance_details']) && is_array($data['finance_details'])) {
                $financeData = $this->mapFinanceDetails($data['finance_details']);
                $financeData['contract_id'] = $contract->id;
                $contract->financeContract()->updateOrCreate(
                    ['contract_id' => $contract->id],
                    $financeData
                );

                // Step 2 completed — mark contract as finished
                $contract->update(['status' => 'finished']);
            }

            return $contract->load(['landContract', 'financeContract']);
        });
    }

    /**
     * Map the Step 1 land contract payload from frontend.
     * The full payload is preserved in contract_data JSON for display.
     */
    private function mapLandDetails(array $details): array
    {
        $mapped = [
            'contract_data' => $details,
        ];

        if (isset($details['landNumber']) || isset($details['land_number'])) {
            $mapped['land_number'] = $details['landNumber'] ?? $details['land_number'] ?? null;
        }
        if (isset($details['blockNumber']) || isset($details['block_number'])) {
            $mapped['block_number'] = $details['blockNumber'] ?? $details['block_number'] ?? null;
        }
        if (isset($details['landArea']) || isset($details['land_area'])) {
            $mapped['land_area'] = $details['landArea'] ?? $details['land_area'] ?? null;
        }
        if (isset($details['landType']) || isset($details['land_type'])) {
            $mapped['land_type'] = $details['landType'] ?? $details['land_type'] ?? null;
        }

        return $mapped;
    }

    /**
     * Map the Step 2 financial receipt payload (camelCase from frontend)
     * to the FinanceContract model's fillable fields.
     *
     * The full payload is preserved in receipt_data JSON for display.
     */
    private function mapFinanceDetails(array $details): array
    {
        // Store the entire payload as receipt_data for the frontend to read back
        $mapped = [
            'receipt_data' => $details,
        ];

        // Also map known numeric fields to the legacy columns (only if set)
        if (isset($details['totalAmount']) || isset($details['total_price']) || isset($details['salePrice'])) {
            $mapped['total_price'] = $details['totalAmount'] ?? $details['total_price'] ?? $details['salePrice'] ?? null;
        }
        if (isset($details['cashAmount']) || isset($details['down_payment'])) {
            $mapped['down_payment'] = $details['cashAmount'] ?? $details['down_payment'] ?? null;
        }
        if (isset($details['remainingAmount']) || isset($details['remaining_balance'])) {
            $mapped['remaining_balance'] = $details['remainingAmount'] ?? $details['remaining_balance'] ?? null;
        }

        // Only remove actual null values — NOT empty strings or zeros
        return array_filter($mapped, fn($v) => $v !== null);
    }

    /**
     * Get summary of contracts for dashboard.
     */
    public function getSummary()
    {
        return [
            'total_contracts' => Contract::where('is_hidden', false)->count(),
            'total_sales'     => Contract::where('is_hidden', false)->sum('sale_price'),
            'recent_contracts'=> Contract::where('is_hidden', false)->with(['client', 'listing'])->orderByDesc('id')->take(5)->get(),
        ];
    }
}

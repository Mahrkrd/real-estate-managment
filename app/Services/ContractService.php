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

            if ($data['contract_type'] === 'land' && isset($data['land_details'])) {
                $landData = $data['land_details'];
                $landData['contract_id'] = $contract->id;
                LandContract::create($landData);
            }

            if ($data['contract_type'] === 'finance' && isset($data['finance_details'])) {
                $financeData = $data['finance_details'];
                $financeData['contract_id'] = $contract->id;
                FinanceContract::create($financeData);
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

            if ($contract->contract_type === 'land' && isset($data['land_details'])) {
                $contract->landContract()->updateOrCreate(
                    ['contract_id' => $contract->id],
                    $data['land_details']
                );
            }

            if ($contract->contract_type === 'finance' && isset($data['finance_details'])) {
                $contract->financeContract()->updateOrCreate(
                    ['contract_id' => $contract->id],
                    $data['finance_details']
                );
            }

            return $contract->load(['landContract', 'financeContract']);
        });
    }

    /**
     * Get summary of contracts for dashboard.
     */
    public function getSummary()
    {
        return [
            'total_contracts' => Contract::count(),
            'total_sales' => Contract::sum('sale_price'),
            'recent_contracts' => Contract::with(['client', 'listing'])->latest()->take(5)->get(),
        ];
    }
}

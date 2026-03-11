<?php

namespace App\Services;

use App\Models\Contract;
use App\Models\LandContract;
use App\Models\FinanceContract;
use App\Models\RentContract;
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

            if (isset($data['rent_details']) && is_array($data['rent_details'])) {
                $rentData = $this->mapRentDetails($data['rent_details']);
                $rentData['contract_id'] = $contract->id;
                RentContract::create($rentData);
            }

            // Automatically update the listing status when a contract is created
            if ($contract->listing_id) {
                $listing = \App\Models\Listing::find($contract->listing_id);
                if ($listing) {
                    if ($contract->contract_type === 'rent') {
                        $listing->update(['listing_status' => 'rented']);

                        // Record rental history
                        \App\Models\ListingSalesHistory::create([
                            'listing_id' => $listing->id,
                            'owner_name' => $contract->buyer_name ?? $listing->owner_name,
                            'owner_phone' => $contract->buyer_phone ?? $listing->owner_phone,
                            'sold_price' => $contract->sale_price ?? $listing->price,
                            'sold_date' => now()->toDateString(),
                        ]);
                    } else {
                        $listing->update(['listing_status' => 'archived']);

                        // Record sales history
                        $ownerName = $contract->buyer_name ?? $listing->owner_name;
                        $ownerPhone = $contract->buyer_phone ?? $listing->owner_phone;
                        $soldPrice = $contract->sale_price ?? $listing->price;

                        if ($ownerName && $ownerPhone && $soldPrice) {
                            \App\Models\ListingSalesHistory::create([
                                'listing_id' => $listing->id,
                                'owner_name' => $ownerName,
                                'owner_phone' => $ownerPhone,
                                'sold_price' => $soldPrice,
                                'sold_date' => now()->toDateString(),
                            ]);
                        }
                    }

                    // ──────────────────────────────────────────────
                    // BUILDING APARTMENT STATUS SYNCRONIZATION
                    // ──────────────────────────────────────────────
                    if ($listing->parent_listing_id) {
                        $parent = \App\Models\Listing::find($listing->parent_listing_id);
                        if ($parent) {
                            $activeCount = \App\Models\Listing::where('parent_listing_id', $parent->id)
                                ->whereNotIn('listing_status', ['archived', 'rented'])
                                ->count();
                            
                            if ($activeCount === 0) {
                                // All apartments are sold/rented. Archive the building.
                                $parent->update(['listing_status' => 'archived']);
                            }
                        }
                    }
                }
            }

            return $contract->load(['landContract', 'financeContract', 'rentContract']);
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
            unset($contractData['land_details'], $contractData['finance_details'], $contractData['rent_details']);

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

            if (isset($data['rent_details']) && is_array($data['rent_details'])) {
                $rentData = $this->mapRentDetails($data['rent_details']);
                $contract->rentContract()->updateOrCreate(
                    ['contract_id' => $contract->id],
                    $rentData
                );
            }

            return $contract->load(['landContract', 'financeContract', 'rentContract']);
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
     * Map rent contract payload from frontend.
     * Full payload preserved in contract_data JSON for display.
     */
    private function mapRentDetails(array $details): array
    {
        $mapped = [
            'contract_data' => $details,
        ];

        if (isset($details['rentType']) || isset($details['rent_type'])) {
            $mapped['rent_type'] = $details['rentType'] ?? $details['rent_type'] ?? null;
        }
        if (isset($details['monthlyRent']) || isset($details['monthly_rent'])) {
            $mapped['monthly_rent'] = $details['monthlyRent'] ?? $details['monthly_rent'] ?? null;
        }
        if (isset($details['rentCurrency']) || isset($details['rent_currency'])) {
            $mapped['rent_currency'] = $details['rentCurrency'] ?? $details['rent_currency'] ?? null;
        }
        if (isset($details['rentStartDate']) || isset($details['rent_start_date'])) {
            $mapped['rent_start_date'] = $details['rentStartDate'] ?? $details['rent_start_date'] ?? null;
        }
        if (isset($details['rentEndDate']) || isset($details['rent_end_date'])) {
            $mapped['rent_end_date'] = $details['rentEndDate'] ?? $details['rent_end_date'] ?? null;
        }
        if (isset($details['rentDurationMonths']) || isset($details['rent_duration_months'])) {
            $mapped['rent_duration_months'] = $details['rentDurationMonths'] ?? $details['rent_duration_months'] ?? null;
        }
        if (isset($details['depositAmount']) || isset($details['deposit_amount'])) {
            $mapped['deposit_amount'] = $details['depositAmount'] ?? $details['deposit_amount'] ?? null;
        }
        if (isset($details['paymentMethod']) || isset($details['payment_method'])) {
            $mapped['payment_method'] = $details['paymentMethod'] ?? $details['payment_method'] ?? null;
        }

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
            'recent_contracts'=> Contract::with(['client', 'listing'])->where('is_hidden', false)->orderByDesc('id')->take(5)->get(),
        ];
    }
}

<?php

namespace App\Services\Managers;

use App\Models\Contract;
use App\Services\ActivityLogger;
use App\Services\ContractService;

/**
 * Contract Manager Service — wraps ContractService with logging and side-effect tracking.
 *
 * This layer adds observability WITHOUT modifying the core ContractService logic.
 * All business logic remains in ContractService.
 */
class ContractManagerService
{
    protected ContractService $contractService;
    protected ActivityLogger $logger;

    public function __construct(ContractService $contractService, ActivityLogger $logger)
    {
        $this->contractService = $contractService;
        $this->logger = $logger;
    }

    /**
     * Create a contract with full activity logging and side-effect tracking.
     */
    public function createContract(array $data): Contract
    {
        $adminId = $data['admin_id'] ?? 0;
        $listingId = $data['listing_id'] ?? null;

        // Capture listing state BEFORE contract creation to track side effects
        $listingBefore = null;
        if ($listingId) {
            $listingBefore = \App\Models\Listing::find($listingId);
        }

        $contract = $this->contractService->createContract($data);

        // Log the creation
        $this->logger->contractCreated($adminId, $contract->id, [
            'contract_number' => $contract->contract_number,
            'contract_type' => $contract->contract_type ?? 'standard',
            'listing_id' => $listingId,
            'sale_price' => $contract->sale_price,
        ]);

        // Track side effects: listing status change
        if ($listingId && $listingBefore) {
            $listingAfter = \App\Models\Listing::find($listingId);
            if ($listingAfter && $listingBefore->listing_status !== $listingAfter->listing_status) {
                $this->logger->listingStatusChanged(
                    $listingId,
                    $listingBefore->listing_status ?? 'available',
                    $listingAfter->listing_status,
                    ['triggered_by' => 'contract_creation', 'contract_id' => $contract->id]
                );
            }

            // Track ownership transfer
            if ($listingAfter && $listingBefore->owner_id !== $listingAfter->owner_id) {
                $this->logger->ownershipTransferred(
                    $listingId,
                    $listingBefore->owner_id,
                    $listingAfter->owner_id,
                    ['contract_id' => $contract->id]
                );
            }

            // Track building auto-archive
            if ($listingBefore->parent_listing_id) {
                $parent = \App\Models\Listing::find($listingBefore->parent_listing_id);
                if ($parent && $parent->listing_status === 'archived') {
                    $this->logger->buildingAutoArchived($parent->id, [
                        'contract_id' => $contract->id,
                        'last_apartment_id' => $listingId,
                    ]);
                }
            }
        }

        return $contract;
    }

    /**
     * Update a contract with logging.
     */
    public function updateContract(int $id, array $data): Contract
    {
        $contract = $this->contractService->updateContract($id, $data);

        $this->logger->contractUpdated($contract->admin_id, $contract->id, [
            'contract_number' => $contract->contract_number,
        ]);

        return $contract;
    }

    /**
     * Delete a contract with logging.
     */
    public function deleteContract(int $adminId, int $contractId): void
    {
        $contract = Contract::find($contractId);

        $this->logger->contractDeleted($adminId, $contractId, [
            'contract_number' => $contract?->contract_number,
            'contract_type' => $contract?->contract_type,
        ]);

        // Deletion is handled by the controller — this method only logs.
    }

    /**
     * Hide a contract with logging.
     */
    public function hideContract(int $adminId, int $contractId): void
    {
        $this->logger->contractHidden($adminId, $contractId);
    }

    /**
     * Log contract creation (without creating — for when controller handles creation directly).
     */
    public function logCreated(int $adminId, Contract $contract): void
    {
        $this->logger->contractCreated($adminId, $contract->id, [
            'contract_number' => $contract->contract_number,
            'contract_type' => $contract->contract_type ?? 'standard',
            'listing_id' => $contract->listing_id,
            'sale_price' => $contract->sale_price,
        ]);
    }

    /**
     * Log contract update (without updating — for when controller handles update directly).
     */
    public function logUpdated(int $adminId, Contract $contract): void
    {
        $this->logger->contractUpdated($adminId, $contract->id, [
            'contract_number' => $contract->contract_number,
        ]);
    }

    /**
     * Access the underlying service for direct calls.
     */
    public function getService(): ContractService
    {
        return $this->contractService;
    }
}

<?php

namespace App\Services\Managers;

use App\Models\Listing;
use App\Services\ActivityLogger;
use App\Services\ListingService;

/**
 * Listing Manager Service — wraps ListingService with logging and observability.
 *
 * This layer adds activity tracking WITHOUT modifying the core ListingService logic.
 */
class ListingManagerService
{
    protected ListingService $listingService;
    protected ActivityLogger $logger;

    public function __construct(ListingService $listingService, ActivityLogger $logger)
    {
        $this->listingService = $listingService;
        $this->logger = $logger;
    }

    /**
     * Create a listing with activity logging.
     */
    public function createListing(array $data): Listing
    {
        $listing = $this->listingService->createListing($data);

        $this->logger->listingCreated($listing->admin_id, $listing->id, [
            'title' => $listing->title,
            'type' => $listing->type,
            'status' => $listing->status,
            'project_id' => $listing->project_id,
            'building_id' => $listing->building_id,
        ]);

        return $listing;
    }

    /**
     * Update a listing with activity logging.
     */
    public function updateListing(int $adminId, int $listingId, array $changes = []): void
    {
        $this->logger->listingUpdated($adminId, $listingId, [
            'changed_fields' => array_keys($changes),
        ]);
    }

    /**
     * Delete a listing with activity logging.
     */
    public function deleteListing(int $adminId, int $listingId): void
    {
        $this->logger->listingDeleted($adminId, $listingId);
    }

    /**
     * Archive a listing with activity logging.
     */
    public function archiveListing(int $listingId): Listing
    {
        $listing = Listing::find($listingId);
        $oldStatus = $listing?->listing_status ?? 'available';

        $result = $this->listingService->archiveListing($listingId);

        $this->logger->listingStatusChanged($listingId, $oldStatus, 'archived', [
            'triggered_by' => 'manual_archive',
        ]);

        return $result;
    }

    /**
     * Log a listing status change (without performing the update).
     */
    public function logStatusChanged(int $listingId, string $oldStatus, string $newStatus, array $context = []): void
    {
        $this->logger->listingStatusChanged($listingId, $oldStatus, $newStatus, $context);
    }

    /**
     * Access the underlying service.
     */
    public function getService(): ListingService
    {
        return $this->listingService;
    }
}

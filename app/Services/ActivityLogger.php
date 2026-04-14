<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;

/**
 * Centralized activity logging service.
 *
 * Observes and records business-critical events WITHOUT affecting any logic.
 * All methods are fire-and-forget — exceptions inside logging never propagate.
 */
class ActivityLogger
{
    protected string $channel = 'activity';

    /**
     * Log contract creation.
     */
    public function contractCreated(int $adminId, int $contractId, array $context = []): void
    {
        $this->log('contract.created', array_merge([
            'admin_id' => $adminId,
            'contract_id' => $contractId,
        ], $context));
    }

    /**
     * Log contract update.
     */
    public function contractUpdated(int $adminId, int $contractId, array $context = []): void
    {
        $this->log('contract.updated', array_merge([
            'admin_id' => $adminId,
            'contract_id' => $contractId,
        ], $context));
    }

    /**
     * Log contract deletion.
     */
    public function contractDeleted(int $adminId, int $contractId, array $context = []): void
    {
        $this->log('contract.deleted', array_merge([
            'admin_id' => $adminId,
            'contract_id' => $contractId,
        ], $context));
    }

    /**
     * Log contract hidden.
     */
    public function contractHidden(int $adminId, int $contractId, array $context = []): void
    {
        $this->log('contract.hidden', array_merge([
            'admin_id' => $adminId,
            'contract_id' => $contractId,
        ], $context));
    }

    /**
     * Log listing creation.
     */
    public function listingCreated(int $adminId, int $listingId, array $context = []): void
    {
        $this->log('listing.created', array_merge([
            'admin_id' => $adminId,
            'listing_id' => $listingId,
        ], $context));
    }

    /**
     * Log listing update.
     */
    public function listingUpdated(int $adminId, int $listingId, array $context = []): void
    {
        $this->log('listing.updated', array_merge([
            'admin_id' => $adminId,
            'listing_id' => $listingId,
        ], $context));
    }

    /**
     * Log listing deletion.
     */
    public function listingDeleted(int $adminId, int $listingId, array $context = []): void
    {
        $this->log('listing.deleted', array_merge([
            'admin_id' => $adminId,
            'listing_id' => $listingId,
        ], $context));
    }

    /**
     * Log listing status change (archive, rent trigger from contract).
     */
    public function listingStatusChanged(int $listingId, string $oldStatus, string $newStatus, array $context = []): void
    {
        $this->log('listing.status_changed', array_merge([
            'listing_id' => $listingId,
            'old_status' => $oldStatus,
            'new_status' => $newStatus,
        ], $context));
    }

    /**
     * Log building archive triggered by all-apartments-sold.
     */
    public function buildingAutoArchived(int $buildingListingId, array $context = []): void
    {
        $this->log('building.auto_archived', array_merge([
            'parent_listing_id' => $buildingListingId,
            'trigger' => 'all_apartments_completed',
        ], $context));
    }

    /**
     * Log building creation.
     */
    public function buildingCreated(int $adminId, int $buildingId, array $context = []): void
    {
        $this->log('building.created', array_merge([
            'admin_id' => $adminId,
            'building_id' => $buildingId,
        ], $context));
    }

    /**
     * Log building update.
     */
    public function buildingUpdated(int $adminId, int $buildingId, array $context = []): void
    {
        $this->log('building.updated', array_merge([
            'admin_id' => $adminId,
            'building_id' => $buildingId,
        ], $context));
    }

    /**
     * Log building deletion.
     */
    public function buildingDeleted(int $adminId, int $buildingId, array $context = []): void
    {
        $this->log('building.deleted', array_merge([
            'admin_id' => $adminId,
            'building_id' => $buildingId,
        ], $context));
    }

    /**
     * Log successful login.
     */
    public function loginSucceeded(int $adminId, string $email, array $context = []): void
    {
        $this->log('auth.login_succeeded', array_merge([
            'admin_id' => $adminId,
            'email' => $email,
        ], $context));
    }

    /**
     * Log failed login attempt.
     */
    public function loginFailed(string $email, array $context = []): void
    {
        $this->log('auth.login_failed', array_merge([
            'email' => $email,
        ], $context));
    }

    /**
     * Log logout.
     */
    public function loggedOut(int $adminId, array $context = []): void
    {
        $this->log('auth.logout', array_merge([
            'admin_id' => $adminId,
        ], $context));
    }

    /**
     * Log owner creation.
     */
    public function ownerCreated(int $adminId, int $ownerId, array $context = []): void
    {
        $this->log('owner.created', array_merge([
            'admin_id' => $adminId,
            'owner_id' => $ownerId,
        ], $context));
    }

    /**
     * Log owner update.
     */
    public function ownerUpdated(int $adminId, int $ownerId, array $context = []): void
    {
        $this->log('owner.updated', array_merge([
            'admin_id' => $adminId,
            'owner_id' => $ownerId,
        ], $context));
    }

    /**
     * Log owner deletion.
     */
    public function ownerDeleted(int $adminId, int $ownerId, array $context = []): void
    {
        $this->log('owner.deleted', array_merge([
            'admin_id' => $adminId,
            'owner_id' => $ownerId,
        ], $context));
    }

    /**
     * Log owner linked to project.
     */
    public function ownerLinkedToProject(int $ownerId, int $projectId, array $context = []): void
    {
        $this->log('owner.linked_to_project', array_merge([
            'owner_id' => $ownerId,
            'project_id' => $projectId,
        ], $context));
    }

    /**
     * Log ownership transfer (side effect of contract creation).
     */
    public function ownershipTransferred(int $listingId, ?int $fromOwnerId, ?int $toOwnerId, array $context = []): void
    {
        $this->log('listing.ownership_transferred', array_merge([
            'listing_id' => $listingId,
            'from_owner_id' => $fromOwnerId,
            'to_owner_id' => $toOwnerId,
        ], $context));
    }

    /**
     * Core logging method. Wraps in try-catch so logging failures never affect business logic.
     */
    public function log(string $event, array $context = []): void
    {
        try {
            Log::channel($this->channel)->info($event, array_merge($context, [
                'timestamp' => now()->toIso8601String(),
            ]));
        } catch (\Throwable $e) {
            // Logging must NEVER break the application.
            // Fall back to the default log channel silently.
            try {
                Log::warning("ActivityLogger failed for [{$event}]: {$e->getMessage()}");
            } catch (\Throwable $ignored) {
                // Completely silent — no side effects.
            }
        }
    }
}

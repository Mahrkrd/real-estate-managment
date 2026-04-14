<?php

namespace App\Services\Managers;

use App\Models\Owner;
use App\Services\ActivityLogger;

/**
 * Owner Manager Service — adds logging and observability to owner operations.
 *
 * Unlike contracts/listings, owners don't have a separate service class.
 * This manager wraps direct model operations with activity tracking.
 */
class OwnerManagerService
{
    protected ActivityLogger $logger;

    public function __construct(ActivityLogger $logger)
    {
        $this->logger = $logger;
    }

    /**
     * Log owner creation.
     */
    public function logCreated(int $adminId, Owner $owner): void
    {
        $this->logger->ownerCreated($adminId, $owner->id, [
            'name' => $owner->name,
            'type' => $owner->type,
        ]);
    }

    /**
     * Log owner update.
     */
    public function logUpdated(int $adminId, Owner $owner, array $changes = []): void
    {
        $this->logger->ownerUpdated($adminId, $owner->id, [
            'name' => $owner->name,
            'changed_fields' => array_keys($changes),
        ]);
    }

    /**
     * Log owner deletion.
     */
    public function logDeleted(int $adminId, int $ownerId): void
    {
        $this->logger->ownerDeleted($adminId, $ownerId);
    }

    /**
     * Log owner linked to project.
     */
    public function logLinkedToProject(int $ownerId, int $projectId): void
    {
        $this->logger->ownerLinkedToProject($ownerId, $projectId);
    }
}

<?php

namespace App\Services\Managers;

use App\Models\Contract;
use App\Models\Owner;
use App\Models\Project;
use App\Services\ActivityLogger;

/**
 * Project Manager Service — handles cross-cutting concerns for project operations.
 *
 * Owner sync is triggered at write-time: listing assignment, contract creation,
 * listing archive/rent, and owner manual linking. GET endpoints are read-only.
 */
class ProjectManagerService
{
    protected ActivityLogger $logger;

    public function __construct(ActivityLogger $logger)
    {
        $this->logger = $logger;
    }

    /**
     * Detect and sync owners from listings and contracts into the project_owners pivot.
     *
     * Called from write endpoints (listing assignment, contract creation, etc.)
     * to keep the project owners pivot up to date.
     *
     * @param  Project  $project  The project with listings and buildings already loaded.
     * @return array  List of newly attached owner IDs (empty if none added).
     */
    public function syncProjectOwners(Project $project): array
    {
        $autoOwnerIds = collect();

        // Collect from direct project listings
        foreach ($project->listings as $listing) {
            if ($listing->owner_id) $autoOwnerIds->push($listing->owner_id);
            if ($listing->seller_owner_id) $autoOwnerIds->push($listing->seller_owner_id);
        }

        // Collect from building apartment listings
        foreach ($project->buildings as $building) {
            foreach ($building->listings as $apt) {
                if ($apt->owner_id) $autoOwnerIds->push($apt->owner_id);
                if ($apt->seller_owner_id) $autoOwnerIds->push($apt->seller_owner_id);
            }
        }

        // Collect from contracts linked to project listings
        $contractOwnerIds = Contract::whereHas('listing', fn($q) => $q->where('project_id', $project->id))
            ->get(['owner_id', 'buyer_owner_id'])
            ->flatMap(fn($c) => array_filter([$c->owner_id, $c->buyer_owner_id]))
            ->unique();

        $autoOwnerIds = $autoOwnerIds->merge($contractOwnerIds)->filter()->unique()->values();

        $newlyAttached = [];

        if ($autoOwnerIds->isNotEmpty()) {
            $existing = $project->owners()->pluck('owner_id')->toArray();
            $toAttach = $autoOwnerIds->diff($existing)->toArray();

            if (!empty($toAttach)) {
                // Verify these owner IDs actually exist before attaching
                $validIds = Owner::whereIn('id', $toAttach)->pluck('id')->toArray();

                if (!empty($validIds)) {
                    $project->owners()->attach($validIds);
                    $newlyAttached = $validIds;

                    // Log the auto-sync (non-blocking)
                    try {
                        $this->logger->log('project.owners_auto_synced', [
                            'project_id' => $project->id,
                            'newly_attached_owner_ids' => $validIds,
                            'total_project_owners' => count($existing) + count($validIds),
                            'trigger' => 'write_sync',
                        ]);
                    } catch (\Throwable $e) {
                        // Non-blocking
                    }
                }
            }
        }

        return $newlyAttached;
    }

    /**
     * Log project creation.
     */
    public function logCreated(int $adminId, Project $project): void
    {
        $this->logger->log('project.created', [
            'admin_id' => $adminId,
            'project_id' => $project->id,
            'name' => $project->name,
        ]);
    }

    /**
     * Log project update.
     */
    public function logUpdated(int $adminId, Project $project): void
    {
        $this->logger->log('project.updated', [
            'admin_id' => $adminId,
            'project_id' => $project->id,
            'name' => $project->name,
        ]);
    }

    /**
     * Log project deletion.
     */
    public function logDeleted(int $adminId, int $projectId): void
    {
        $this->logger->log('project.deleted', [
            'admin_id' => $adminId,
            'project_id' => $projectId,
        ]);
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Owner;
use App\Models\Project;
use App\Services\Managers\OwnerManagerService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;

class OwnerController extends Controller
{
    protected OwnerManagerService $ownerManager;

    public function __construct(OwnerManagerService $ownerManager)
    {
        $this->ownerManager = $ownerManager;
    }

    public function index(Request $request)
    {
        try {
            // Guard: if owners table doesn't exist yet (migrations pending), return empty
            if (!\Illuminate\Support\Facades\Schema::hasTable('owners')) {
                return response()->json([
                    'data' => [], 'total' => 0, 'per_page' => 100,
                    'current_page' => 1, 'last_page' => 1,
                    'message' => 'Owners table not yet created — run: php artisan migrate'
                ]);
            }

            $user = $request->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }
            $query = Owner::with('projects')->orderByDesc('id');

            if ($user->role !== 'super_admin') {
                $query->forAdmin($user->id);
            }

            if ($request->filled('search')) {
                $q = $request->search;
                $query->where(function ($sub) use ($q) {
                    $sub->where('name',  'like', "%{$q}%")
                        ->orWhere('phone', 'like', "%{$q}%")
                        ->orWhere('phone2', 'like', "%{$q}%")
                        ->orWhere('id', $q);
                });
            }

            // Filter by owner type: 'main' or 'project'
            if ($request->filled('type')) {
                $query->where('type', $request->type);
            }

            // context=main → owners who have at least one listing/contract NOT in any project
            if ($request->input('context') === 'main') {
                $query->where(function ($q) {
                    $q->whereHas('listings', fn($lq) => $lq->whereNull('project_id'))
                      ->orWhereHas('sellerListings', fn($lq) => $lq->whereNull('project_id'))
                      ->orWhereHas('contracts', fn($cq) => $cq->where(function ($cqq) {
                          $cqq->doesntHave('listing')
                              ->orWhereHas('listing', fn($lq) => $lq->whereNull('project_id'));
                      }))
                      ->orWhereHas('buyerContracts', fn($cq) => $cq->where(function ($cqq) {
                          $cqq->doesntHave('listing')
                              ->orWhereHas('listing', fn($lq) => $lq->whereNull('project_id'));
                      }));
                });
            }

            // Filter to owners linked to a specific project (via pivot table)
            if ($request->filled('project_id')) {
                $projectId = $request->project_id;
                $query->where(function ($q) use ($projectId) {
                    $q->whereHas('projects', fn($pq) => $pq->where('projects.id', $projectId))
                      ->orWhereHas('listings', fn($lq) => $lq->where('project_id', $projectId))
                      ->orWhereHas('sellerListings', fn($lq) => $lq->where('project_id', $projectId))
                      ->orWhereHas('contracts', fn($cq) => $cq->whereHas('listing', fn($lq) => $lq->where('project_id', $projectId)))
                      ->orWhereHas('buyerContracts', fn($cq) => $cq->whereHas('listing', fn($lq) => $lq->where('project_id', $projectId)));
                });
            }

            $requestPerPage = (int) $request->get('per_page', -1);
            $total   = $query->count();

            if ($requestPerPage === -1) {
                $items = $query->get();
                $perPage = $total;
                $page = 1;
            } else {
                $perPage = $requestPerPage;
                $page    = max(1, (int) $request->get('page', 1));
                $items   = (clone $query)->skip(($page - 1) * $perPage)->take($perPage)->get();
            }

            return response()->json([
                'data'         => $items,
                'total'        => $total,
                'per_page'     => $perPage,
                'current_page' => $page,
                'last_page'    => (int) ceil($total / max(1, $perPage)),
            ]);
        } catch (\Throwable $e) {
            Log::error('OwnerController@index: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => 'Failed to load owners'], 500);
        }
    }

    public function store(Request $request)
    {
        try {
            if (!Schema::hasTable('owners')) {
                return response()->json(['success' => false, 'message' => 'Owners table not yet created — run: php artisan migrate'], 503);
            }
            $data = $request->validate([
                'name'          => 'required|string|max:255',
                'phone'         => 'nullable|string|max:50',
                'phone2'        => 'nullable|string|max:50',
                'default_phone' => 'nullable|string|max:50',
                'email'         => 'nullable|email|max:255',
                'address'       => 'nullable|string',
                'notes'         => 'nullable|string',
            ]);

            $user = $request->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }

            // Check unique phone constraint within the same admin's owners only
            $phones = array_filter([
                $data['phone'] ?? null,
                $data['phone2'] ?? null,
            ]);

            if (!empty($phones)) {
                $existing = Owner::where('admin_id', $user->id)
                    ->where(function ($q) use ($phones) {
                        $q->whereIn('phone', $phones)
                          ->orWhereIn('phone2', $phones);
                    })->first();

                if ($existing) {
                    return response()->json([
                        'success' => false,
                        'message' => 'An owner with this phone number already exists',
                        'errors'  => ['phone' => ['This phone number is already registered to: ' . $existing->name]],
                    ], 422);
                }
            }

            $data['admin_id'] = $user->id;

            // Validate: at least one phone number required
            if (empty($data['phone']) && empty($data['phone2'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Validation failed',
                    'errors'  => ['phone' => ['At least one phone number is required.']],
                ], 422);
            }

            // Resolve default_phone: auto-set if empty or doesn't match either phone
            $p1 = $data['phone'] ?? null;
            $p2 = $data['phone2'] ?? null;
            $dp = $data['default_phone'] ?? null;
            if (empty($dp) || ($dp !== $p1 && $dp !== $p2)) {
                $data['default_phone'] = !empty($p1) ? $p1 : ($p2 ?: null);
            }

            // If project_id is provided, mark as project owner type
            $projectId = $request->input('project_id');
            if ($projectId) {
                $data['type'] = 'project';
            }

            $owner = Owner::create($data);

            // Auto-attach to project if project_id provided
            if ($projectId) {
                $owner->projects()->syncWithoutDetaching([$projectId]);
            }

            $owner->load('projects');

            // Activity logging via manager service (non-blocking)
            try {
                $this->ownerManager->logCreated($user->id, $owner);
            } catch (\Throwable $logError) {
                // Non-blocking
            }

            return response()->json(['success' => true, 'data' => $owner], 201);
        } catch (ValidationException $e) {
            return response()->json(['success' => false, 'message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\Throwable $e) {
            Log::error('OwnerController@store: ' . $e->getMessage(), [
                'exception' => get_class($e),
                'file'      => $e->getFile(),
                'line'      => $e->getLine(),
            ]);
            return response()->json(['success' => false, 'message' => 'Failed to create owner: ' . $e->getMessage()], 500);
        }
    }

    public function show($id)
    {
        try {
            if (!Schema::hasTable('owners')) {
                return response()->json(['success' => false, 'message' => 'Owners table not yet created — run: php artisan migrate'], 503);
            }
            $user = request()->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }
            $owner = Owner::with(['listings.project', 'contracts.listing.project', 'buyerContracts.listing.project', 'projects'])->findOrFail($id);

            if ($user->role !== 'super_admin' && $owner->admin_id !== $user->id) {
                return response()->json(['success' => false, 'message' => 'Forbidden'], 403);
            }

            return response()->json(['success' => true, 'data' => $owner]);
        } catch (ModelNotFoundException $e) {
            return response()->json(['success' => false, 'message' => 'Owner not found'], 404);
        } catch (\Throwable $e) {
            Log::error('OwnerController@show: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => 'Failed to load owner'], 500);
        }
    }

    public function update(Request $request, $id)
    {
        try {
            if (!Schema::hasTable('owners')) {
                return response()->json(['success' => false, 'message' => 'Owners table not yet created — run: php artisan migrate'], 503);
            }
            $user = $request->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }
            $owner = Owner::findOrFail($id);

            if ($owner->admin_id !== $user->id) {
                return response()->json(['success' => false, 'message' => 'Forbidden'], 403);
            }

            $data = $request->validate([
                'name'          => 'sometimes|required|string|max:255',
                'phone'         => 'nullable|string|max:50',
                'phone2'        => 'nullable|string|max:50',
                'default_phone' => 'nullable|string|max:50',
                'email'         => 'nullable|email|max:255',
                'address'       => 'nullable|string',
                'notes'         => 'nullable|string',
            ]);

            // Check unique phone constraint within the same admin's owners only (exclude current owner)
            $phones = array_filter([
                $data['phone'] ?? null,
                $data['phone2'] ?? null,
            ]);

            if (!empty($phones)) {
                $existing = Owner::where('id', '!=', $id)
                    ->where('admin_id', $user->id)
                    ->where(function ($q) use ($phones) {
                        $q->whereIn('phone', $phones)
                          ->orWhereIn('phone2', $phones);
                    })->first();

                if ($existing) {
                    return response()->json([
                        'success' => false,
                        'message' => 'An owner with this phone number already exists',
                        'errors'  => ['phone' => ['This phone number is already registered to: ' . $existing->name]],
                    ], 422);
                }
            }

            // Validate: at least one phone required when phones are being updated
            if (array_key_exists('phone', $data) || array_key_exists('phone2', $data)) {
                $p1 = array_key_exists('phone', $data) ? ($data['phone'] ?? null) : $owner->phone;
                $p2 = array_key_exists('phone2', $data) ? ($data['phone2'] ?? null) : $owner->phone2;
                if (empty($p1) && empty($p2)) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Validation failed',
                        'errors'  => ['phone' => ['At least one phone number is required.']],
                    ], 422);
                }
                // Resolve default_phone for update
                $dp = $data['default_phone'] ?? $owner->default_phone;
                if (empty($dp) || ($dp !== $p1 && $dp !== $p2)) {
                    $data['default_phone'] = !empty($p1) ? $p1 : ($p2 ?: null);
                }
            }

            $owner->update($data);

            // SNAPSHOT STRATEGY: We intentionally do NOT cascade name/phone changes
            // to Listing.owner_name / Listing.owner_phone / Building.owner_name / Building.owner_phone.
            // Those fields are point-in-time snapshots frozen at listing creation.
            // The owner_id FK is the authoritative source for current owner data.

            // Activity logging via manager service (non-blocking)
            try {
                $this->ownerManager->logUpdated($user->id, $owner, $data);
            } catch (\Throwable $logError) {
                // Non-blocking
            }

            return response()->json(['success' => true, 'data' => $owner->fresh()]);
        } catch (ValidationException $e) {
            return response()->json(['success' => false, 'message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (ModelNotFoundException $e) {
            return response()->json(['success' => false, 'message' => 'Owner not found'], 404);
        } catch (\Throwable $e) {
            Log::error('OwnerController@update: ' . $e->getMessage(), [
                'exception' => get_class($e),
                'file'      => $e->getFile(),
                'line'      => $e->getLine(),
            ]);
            return response()->json(['success' => false, 'message' => 'Failed to update owner: ' . $e->getMessage()], 500);
        }
    }

    public function destroy($id)
    {
        try {
            if (!Schema::hasTable('owners')) {
                return response()->json(['success' => false, 'message' => 'Owners table not yet created — run: php artisan migrate'], 503);
            }
            $user = request()->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }
            $owner = Owner::findOrFail($id);

            if ($owner->admin_id !== $user->id) {
                return response()->json(['success' => false, 'message' => 'Forbidden'], 403);
            }

            $owner->projects()->detach();
            $owner->delete();

            // Activity logging via manager service (non-blocking)
            try {
                $this->ownerManager->logDeleted($user->id, (int) $id);
            } catch (\Throwable $logError) {
                // Non-blocking
            }

            return response()->json(['success' => true, 'message' => 'Owner deleted']);
        } catch (ModelNotFoundException $e) {
            return response()->json(['success' => false, 'message' => 'Owner not found'], 404);
        } catch (\Throwable $e) {
            Log::error('OwnerController@destroy: ' . $e->getMessage(), [
                'exception' => get_class($e),
                'file'      => $e->getFile(),
                'line'      => $e->getLine(),
            ]);
            return response()->json(['success' => false, 'message' => 'Failed to delete owner: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Return filter options: projects list with owner counts for dynamic filter UI.
     */
    public function filterOptions(Request $request)
    {
        try {
            $user = $request->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }

            // Count all owners visible to this user
            $ownerQuery = Owner::query();
            if ($user->role !== 'super_admin') {
                $ownerQuery->where('admin_id', $user->id);
            }
            $totalOwners = (clone $ownerQuery)->count();

            // main_owners = owners with at least one listing or contract NOT inside any project
            $mainOwners = (clone $ownerQuery)->where(function ($q) {
                $q->whereHas('listings', fn($lq) => $lq->whereNull('project_id'))
                  ->orWhereHas('sellerListings', fn($lq) => $lq->whereNull('project_id'))
                  ->orWhereHas('contracts', fn($cq) => $cq->where(function ($cqq) {
                      $cqq->doesntHave('listing')
                          ->orWhereHas('listing', fn($lq) => $lq->whereNull('project_id'));
                  }))
                  ->orWhereHas('buyerContracts', fn($cq) => $cq->where(function ($cqq) {
                      $cqq->doesntHave('listing')
                          ->orWhereHas('listing', fn($lq) => $lq->whereNull('project_id'));
                  }));
            })->count();

            // Get all projects with their owner counts
            $projectQuery = Project::query();
            if ($user->role !== 'super_admin') {
                $projectQuery->where('admin_id', $user->id);
            }
            $projects = $projectQuery
                ->withCount('owners')
                ->orderBy('name')
                ->get(['id', 'name', 'status'])
                ->map(fn($p) => [
                    'id' => $p->id,
                    'name' => $p->name,
                    'status' => $p->status,
                    'owners_count' => $p->owners_count,
                ]);

            return response()->json([
                'success' => true,
                'data' => [
                    'total_owners' => $totalOwners,
                    'main_owners' => $mainOwners,
                    'projects' => $projects,
                ],
            ]);
        } catch (\Throwable $e) {
            Log::error('OwnerController@filterOptions: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => 'Failed to load filter options'], 500);
        }
    }

    /**
     * Link an existing owner to a project (relationship system).
     */
    public function linkToProject(Request $request, $id)
    {
        try {
            $user = $request->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }
            $owner = Owner::findOrFail($id);
            if ($owner->admin_id !== $user->id) {
                return response()->json(['success' => false, 'message' => 'Forbidden'], 403);
            }

            $projectId = $request->input('project_id');
            if (!$projectId) {
                return response()->json(['success' => false, 'message' => 'project_id is required'], 422);
            }

            $owner->projects()->syncWithoutDetaching([$projectId]);
            $owner->load('projects');

            // Activity logging via manager service (non-blocking)
            try {
                $this->ownerManager->logLinkedToProject((int) $id, (int) $projectId);
            } catch (\Throwable $logError) {
                // Non-blocking
            }

            return response()->json(['success' => true, 'data' => $owner]);
        } catch (ModelNotFoundException $e) {
            return response()->json(['success' => false, 'message' => 'Owner not found'], 404);
        } catch (\Throwable $e) {
            Log::error('OwnerController@linkToProject: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => 'Failed to link owner to project'], 500);
        }
    }

    /**
     * Unlink an owner from a project.
     */
    public function unlinkFromProject(Request $request, $id, $projectId)
    {
        try {
            $user = $request->user();
            if (!$user) {
                return response()->json(['success' => false, 'message' => 'Unauthenticated'], 401);
            }
            $owner = Owner::findOrFail($id);
            if ($owner->admin_id !== $user->id) {
                return response()->json(['success' => false, 'message' => 'Forbidden'], 403);
            }

            $owner->projects()->detach($projectId);
            $owner->load('projects');

            return response()->json(['success' => true, 'data' => $owner]);
        } catch (ModelNotFoundException $e) {
            return response()->json(['success' => false, 'message' => 'Owner not found'], 404);
        } catch (\Throwable $e) {
            Log::error('OwnerController@unlinkFromProject: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => 'Failed to unlink owner'], 500);
        }
    }
}
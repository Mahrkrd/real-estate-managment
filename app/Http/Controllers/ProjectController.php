<?php

namespace App\Http\Controllers;

use App\Models\Listing;
use App\Models\Project;
use App\Models\Building;
use App\Models\Owner;
use App\Services\Managers\ProjectManagerService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class ProjectController extends Controller
{
    protected ProjectManagerService $projectManager;

    public function __construct(ProjectManagerService $projectManager)
    {
        $this->projectManager = $projectManager;
    }

    /**
     * GET /projects
     * List all projects with listings count.
     * Regular admins see their own + projects containing their listings.
     * Super admin sees all.
     */
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = Project::with('admin')->withCount(['listings' => function ($q) {
            // Count only top-level project listings, not building apartment sub-listings
            $q->whereNull('building_id')->whereNull('parent_listing_id');
        }])->orderByDesc('id');

        if ($user && $user->role !== 'super_admin') {
            $query->where(function ($q) use ($user) {
                $q->where('admin_id', $user->id)
                  ->orWhereHas('listings', function ($lq) use ($user) {
                      $lq->where('admin_id', $user->id);
                  });
            });
        }

        if ($request->filled('search')) {
            $q = $request->search;
            $query->where(function ($sub) use ($q) {
                $sub->where('name', 'like', "%{$q}%")
                    ->orWhere('city', 'like', "%{$q}%")
                    ->orWhere('developer_name', 'like', "%{$q}%");
            });
        }

        $requestPerPage = (int) $request->get('per_page', -1);
        $total = $query->count();

        if ($requestPerPage === -1) {
            $items = $query->get();
            $perPage = $total ?: 1;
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
    }

    /**
     * POST /projects
     */
    public function store(Request $request)
    {
        $data = $request->all();

        // camelCase → snake_case
        $mapping = [
            'developerName' => 'developer_name',
        ];
        foreach ($mapping as $camel => $snake) {
            if (isset($data[$camel]) && !isset($data[$snake])) {
                $data[$snake] = $data[$camel];
            }
        }

        $data['admin_id'] = $request->user()->id;

        $validator = Validator::make($data, [
            'name'           => 'required|string|max:255',
            'description'    => 'nullable|string',
            'lat'            => 'nullable|numeric',
            'lng'            => 'nullable|numeric',
            'images'         => 'nullable|array',
            'developer_name' => 'nullable|string|max:255',
            'city'           => 'nullable|string|max:255',
            'country'        => 'nullable|string|max:255',
            'status'         => 'nullable|string|in:active,completed',
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Validation error', 'errors' => $validator->errors()], 422);
        }

        try {
            $validated             = $validator->validated();
            $validated['admin_id'] = $data['admin_id'];
            $project               = Project::create($validated);
            $project->load('admin');
            $project->loadCount(['listings' => function ($q) {
                $q->whereNull('building_id')->whereNull('parent_listing_id');
            }]);

            // Activity logging (non-blocking)
            try {
                $this->projectManager->logCreated($data['admin_id'], $project);
            } catch (\Throwable $logError) {
                // Non-blocking
            }

            return response()->json($project, 201);
        } catch (\Exception $e) {
            Log::error('Project Creation Error: ' . $e->getMessage());
            return response()->json(['message' => 'Server error while saving project.'], 500);
        }
    }

    /**
     * GET /projects/{id}
     * Show a project with all its listings and buildings.
     */
    public function show($id)
    {
        $project = Project::with([
            'admin',
            'listings' => function ($q) {
                // Only direct project listings (not building apartments)
                $q->whereNull('building_id')
                  ->with(['admin', 'owner', 'contracts' => function($cq) {
                      $cq->where('is_hidden', false);
                  }, 'salesHistory' => function($sq) {
                      $sq->orderBy('sold_date', 'desc');
                  }])->orderByDesc('id');
            },
            'buildings' => function ($q) {
                $q->with([
                    'listings' => function ($lq) {
                        // Load ALL listings (active + archived) so archive tab can group by building
                        $lq->with(['admin', 'owner', 'contracts' => function($cq) {
                               $cq->where('is_hidden', false);
                           }, 'salesHistory' => function($sq) {
                               $sq->orderBy('sold_date', 'desc');
                           }])->orderBy('created_at', 'asc');
                    },
                    'admin',
                ])->withCount(['listings' => function ($q) {
                    // Count only ACTIVE listings (not archived or rented)
                    $q->whereNotIn('listing_status', ['archived', 'rented']);
                }]);
            },
        ])->withCount(['listings' => function ($q) {
            $q->whereNull('building_id')->whereNull('parent_listing_id');
        }])->findOrFail($id);

        // Append is_favorite for the authenticated user
        $adminId = request()->user()?->id;
        if ($adminId) {
            // Collect all listing IDs: direct project listings + building apartment listings
            $listingIds = $project->listings->pluck('id')->toArray();
            foreach ($project->buildings as $building) {
                foreach ($building->listings as $apt) {
                    $listingIds[] = $apt->id;
                }
            }
            if (!empty($listingIds)) {
                $favIds = \App\Models\Favorite::where('admin_id', $adminId)
                    ->whereIn('listing_id', $listingIds)
                    ->pluck('listing_id')
                    ->toArray();
                foreach ($project->listings as $listing) {
                    $listing->is_favorite = in_array($listing->id, $favIds);
                }
                foreach ($project->buildings as $building) {
                    foreach ($building->listings as $apt) {
                        $apt->is_favorite = in_array($apt->id, $favIds);
                    }
                }
            }
        }

        // Load owners from pivot (populated by write-time sync), ordered alphabetically
        $project->setRelation('owners', $project->owners()->orderBy('name')->get());

        return response()->json($project);
    }

    /**
     * POST /projects/{id}/owners/{ownerId}
     * Explicitly attach an owner to a project.
     */
    public function attachOwner(Request $request, $id, $ownerId)
    {
        $project = Project::findOrFail($id);
        $owner   = Owner::findOrFail($ownerId);

        // Attach only if not already linked
        if (!$project->owners()->where('owner_id', $owner->id)->exists()) {
            $project->owners()->attach($owner->id);
        }

        return response()->json($owner);
    }

    /**
     * DELETE /projects/{id}/owners/{ownerId}
     * Detach an owner from a project.
     */
    public function detachOwner(Request $request, $id, $ownerId)
    {
        $project = Project::findOrFail($id);
        $project->owners()->detach($ownerId);

        return response()->json(['message' => 'Owner removed from project.']);
    }

    /**
     * PUT /projects/{id}
     */
    public function update(Request $request, $id)
    {
        $project = Project::findOrFail($id);
        $user    = $request->user();

        if ($project->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $data = $request->all();

        $mapping = ['developerName' => 'developer_name'];
        foreach ($mapping as $camel => $snake) {
            if (isset($data[$camel]) && !isset($data[$snake])) {
                $data[$snake] = $data[$camel];
            }
        }

        $validator = Validator::make($data, [
            'name'           => 'sometimes|required|string|max:255',
            'description'    => 'nullable|string',
            'lat'            => 'nullable|numeric',
            'lng'            => 'nullable|numeric',
            'images'         => 'nullable|array',
            'developer_name' => 'nullable|string|max:255',
            'city'           => 'nullable|string|max:255',
            'country'        => 'nullable|string|max:255',
            'status'         => 'nullable|string|in:active,completed',
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Validation error', 'errors' => $validator->errors()], 422);
        }

        $project->update($validator->validated());

        // Activity logging (non-blocking)
        try {
            $this->projectManager->logUpdated($user->id, $project);
        } catch (\Throwable $logError) {
            // Non-blocking
        }
        
        // Reload with full relationships to match the show() method
        $project->load([
            'admin',
            'listings' => function ($q) {
                $q->whereNull('building_id')
                  ->with(['salesHistory' => function($sq) {
                      $sq->orderBy('sold_date', 'desc');
                  }])->orderByDesc('id');
            },
            'buildings' => function ($q) {
                $q->with([
                    'listings' => function ($lq) {
                        $lq->with(['salesHistory' => function($sq) {
                            $sq->orderBy('sold_date', 'desc');
                        }])->orderBy('created_at', 'asc');
                    },
                    'admin',
                ])->withCount('listings');
            },
        ]);
        $project->loadCount(['listings' => function ($q) {
            $q->whereNull('building_id')->whereNull('parent_listing_id');
        }]);

        return response()->json($project);
    }

    /**
     * DELETE /projects/{id}
     */
    public function destroy(Request $request, $id)
    {
        $project = Project::findOrFail($id);
        $user    = $request->user();

        if ($project->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        // Detach listings (set project_id = null)
        $project->listings()->update(['project_id' => null]);

        // Activity logging (non-blocking)
        try {
            $this->projectManager->logDeleted($user->id, $project);
        } catch (\Throwable $logError) {
            // Non-blocking
        }

        $project->delete();

        return response()->json(['message' => 'Project deleted.']);
    }

    /**
     * POST /projects/{id}/listings/{listingId}
     * Assign an existing listing to a project.
     */
    public function assignListing(Request $request, $id, $listingId)
    {
        $project = Project::findOrFail($id);
        $listing = Listing::findOrFail($listingId);
        $user    = $request->user();

        if ($listing->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $listing->update(['project_id' => $project->id]);

        // Sync listing's owner(s) to the project pivot
        if ($listing->owner_id) {
            $owner = Owner::find($listing->owner_id);
            if ($owner) {
                $project->owners()->syncWithoutDetaching([$owner->id]);
            }
        }
        if ($listing->seller_owner_id) {
            $seller = Owner::find($listing->seller_owner_id);
            if ($seller) {
                $project->owners()->syncWithoutDetaching([$seller->id]);
            }
        }

        return response()->json(['message' => 'Listing assigned to project.', 'listing' => $listing]);
    }

    /**
     * DELETE /projects/{id}/listings/{listingId}
     * Remove a listing from a project.
     */
    public function removeListing(Request $request, $id, $listingId)
    {
        $listing = Listing::where('id', $listingId)->where('project_id', $id)->firstOrFail();
        $user    = $request->user();

        if ($listing->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $listing->update(['project_id' => null]);

        return response()->json(['message' => 'Listing removed from project.']);
    }

    /**
     * GET /projects/{id}/buildings
     * List all buildings belonging to this project.
     */
    public function listBuildings(Request $request, $id)
    {
        $project = Project::findOrFail($id);

        $buildings = Building::with([
            'listings' => function ($q) {
                $q->with(['salesHistory' => function($sq) {
                    $sq->orderBy('sold_date', 'desc');
                }])->orderBy('created_at', 'asc');
            },
            'admin',
        ])->withCount('listings')
          ->where('project_id', $project->id)
          ->orderBy('priority')
          ->orderByDesc('id')
          ->get();

        return response()->json($buildings);
    }

    /**
     * POST /projects/{id}/buildings
     * Create a new building inside a project.
     */
    public function storeBuilding(Request $request, $id)
    {
        $project = Project::findOrFail($id);
        $user    = $request->user();

        if ($project->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $data = $request->all();

        // camelCase → snake_case
        foreach ([
            'fullAddress'  => 'full_address',
            'areaNumber'   => 'area_number',
            'totalFloors'  => 'total_floors',
            'yearBuilt'    => 'year_built',
            'ownerName'    => 'owner_name',
            'ownerPhone'   => 'owner_phone',
        ] as $camel => $snake) {
            if (isset($data[$camel]) && !isset($data[$snake])) {
                $data[$snake] = $data[$camel];
            }
        }

        $data['admin_id']   = $user->id;
        $data['project_id'] = $project->id;

        // Inherit project coordinates / city when not provided
        if (empty($data['lat']))  $data['lat']  = $project->lat;
        if (empty($data['lng']))  $data['lng']  = $project->lng;
        if (empty($data['city'])) $data['city'] = $project->city ?? '';

        $validator = Validator::make($data, [
            'name'         => 'required|string|max:255',
            'city'         => 'nullable|string|max:255',
            'country'      => 'nullable|string|max:255',
            'district'     => 'nullable|string|max:255',
            'full_address' => 'nullable|string',
            'area_number'  => 'nullable|string|max:100',
            'total_floors' => 'nullable|integer|min:1',
            'year_built'   => 'nullable|integer|min:1800|max:2100',
            'owner_name'   => 'nullable|string|max:255',
            'owner_phone'  => 'nullable|string|max:50',
            'description'  => 'nullable|string',
            'images'       => 'nullable|array',
            'priority'     => 'nullable|integer|min:0',
            'lat'          => 'nullable|numeric',
            'lng'          => 'nullable|numeric',
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Validation error', 'errors' => $validator->errors()], 422);
        }

        try {
            $validated                = $validator->validated();
            $validated['admin_id']    = $data['admin_id'];
            $validated['project_id']  = $data['project_id'];

            $building = Building::create($validated);
            $building->load(['listings', 'admin']);
            $building->loadCount('listings');

            return response()->json($building, 201);
        } catch (\Exception $e) {
            Log::error('Project Building Creation Error: ' . $e->getMessage());
            return response()->json(['message' => 'Server error while saving building.'], 500);
        }
    }
}

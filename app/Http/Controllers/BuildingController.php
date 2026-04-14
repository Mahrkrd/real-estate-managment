<?php

namespace App\Http\Controllers;

use App\Models\Building;
use App\Models\BuildingSalesHistory;
use App\Models\Listing;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;

class BuildingController extends Controller
{
    protected ActivityLogger $logger;

    public function __construct(ActivityLogger $logger)
    {
        $this->logger = $logger;
    }

    /**
     * List all buildings (with their listings count).
     * Regular admins see only their own; super_admin sees all.
     */
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = Building::with(['admin', 'salesHistory' => function($q) {
            $q->orderBy('sold_date', 'desc');
        }])->withCount('listings')->orderByDesc('id');

        if ($user && $user->role !== 'super_admin') {
            // Show buildings the admin created OR buildings that contain their listings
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
                    ->orWhere('owner_name', 'like', "%{$q}%");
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
     * Create a new building.
     */
    public function store(Request $request)
    {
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

        $data['admin_id'] = $request->user()->id;

        $validator = Validator::make($data, [
            'name'         => 'required|string|max:255',
            'owner_name'   => 'nullable|string|max:255',
            'owner_phone'  => 'nullable|string|max:255',
            'description'  => 'nullable|string',
            'city'         => 'required|string',
            'country'      => 'nullable|string',
            'district'     => 'nullable|string',
            'full_address' => 'nullable|string',
            'area_number'  => 'nullable|string',
            'total_floors' => 'nullable|integer|min:1',
            'year_built'   => 'nullable|integer',
            'lat'          => 'required|numeric',
            'lng'          => 'required|numeric',
            'images'       => 'nullable|array',
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Validation error', 'errors' => $validator->errors()], 422);
        }

        try {
            $validated = $validator->validated();
            $validated['admin_id'] = $data['admin_id'];
            $building = Building::create($validated);
            $building->load(['listings.admin', 'admin']);

            // Activity logging (non-blocking)
            try {
                $this->logger->buildingCreated($data['admin_id'], $building->id);
            } catch (\Throwable $logError) {
                // Non-blocking
            }

            return response()->json($building, 201);
        } catch (\Exception $e) {
            Log::error('Building Creation Error: ' . $e->getMessage());
            return response()->json(['message' => 'Server error while saving building.'], 500);
        }
    }

    /**
     * Show a single building with all its listings.
     */
    public function show($id)
    {
        $building = Building::with(['listings' => function ($q) {
            $q->with(['admin', 'owner', 'contracts', 'salesHistory' => function ($sq) {
                $sq->orderBy('sold_date', 'desc');
            }]);
        }, 'admin', 'salesHistory' => function($q) {
            $q->orderBy('sold_date', 'desc');
        }])->findOrFail($id);

        return response()->json($building);
    }

    /**
     * Update a building.
     */
    public function update(Request $request, $id)
    {
        $building = Building::findOrFail($id);
        $user     = $request->user();

        if ($building->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $data = $request->all();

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

        $validator = Validator::make($data, [
            'name'         => 'sometimes|required|string|max:255',
            'owner_name'   => 'sometimes|nullable|string|max:255',
            'owner_phone'  => 'sometimes|nullable|string|max:255',
            'description'  => 'sometimes|nullable|string',
            'city'         => 'sometimes|required|string',
            'country'      => 'sometimes|nullable|string',
            'district'     => 'sometimes|nullable|string',
            'full_address' => 'sometimes|nullable|string',
            'area_number'  => 'sometimes|nullable|string',
            'total_floors' => 'sometimes|nullable|integer|min:1',
            'year_built'   => 'sometimes|nullable|integer',
            'lat'          => 'sometimes|required|numeric',
            'lng'          => 'sometimes|required|numeric',
            'images'       => 'sometimes|nullable|array',
            'status'       => 'sometimes|string|in:available,archived',
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Validation error', 'errors' => $validator->errors()], 422);
        }

        $validatedData = $validator->validated();
        
        // SALES HISTORY TRACKING FOR BUILDINGS
        // When archiving a building (status = 'archived'), save owner info to building_sales_history
        if (isset($validatedData['status']) && $validatedData['status'] === 'archived') {
            $ownerName = $validatedData['owner_name'] ?? $building->owner_name;
            $ownerPhone = $validatedData['owner_phone'] ?? $building->owner_phone;
            // For buildings, price is not stored directly - use a price from data if provided
            $soldPrice = $data['price'] ?? $data['soldPrice'] ?? 0;
            
            if ($ownerName && $ownerPhone && $soldPrice > 0) {
                BuildingSalesHistory::create([
                    'building_id' => $building->id,
                    'owner_name' => $ownerName,
                    'owner_phone' => $ownerPhone,
                    'sold_price' => $soldPrice,
                    'sold_date' => now()->toDateString(),
                ]);
            }
        }

        $building->update($validatedData);
        $building->load(['listings.admin', 'admin', 'salesHistory']);

        // Activity logging (non-blocking)
        try {
            $this->logger->buildingUpdated(
                $user->id,
                $building->id,
                ['changed_fields' => array_keys($validatedData)]
            );
        } catch (\Throwable $logError) {
            // Non-blocking
        }

        return response()->json($building);
    }

    /**
     * Delete a building (only if it has no listings).
     */
    public function destroy(Request $request, $id)
    {
        $building = Building::findOrFail($id);
        $user     = $request->user();

        if ($building->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        if ($building->listings()->count() > 0) {
            return response()->json([
                'message' => 'Cannot delete building with existing listings. Remove all listings first.',
            ], 422);
        }

        $building->delete();

        // Activity logging (non-blocking)
        try {
            $this->logger->buildingDeleted($user->id, (int) $id);
        } catch (\Throwable $logError) {
            // Non-blocking
        }

        return response()->json(['message' => 'Building deleted successfully']);
    }

    /**
     * Add a new listing inside a building.
     * This creates a listing and associates it with the building.
     */
    public function addListing(Request $request, $id)
    {
        $building = Building::findOrFail($id);
        $user     = $request->user();

        $data = $request->all();

        // camelCase → snake_case
        foreach ([
            'ownerName'   => 'owner_name',
            'ownerPhone'  => 'owner_phone',
            'ownerId'     => 'owner_id',
            'yearBuilt'   => 'year_built',
            'areaNumber'  => 'area_number',
            'fullAddress' => 'full_address',
        ] as $camel => $snake) {
            if (isset($data[$camel]) && !isset($data[$snake])) {
                $data[$snake] = $data[$camel];
            }
        }

        $data['admin_id']    = $user->id;
        $data['building_id'] = $building->id;
        // Inherit location from building
        $data['lat'] = $building->lat;
        $data['lng'] = $building->lng;
        $data['owner_name']  = $data['owner_name'] ?? $building->owner_name;
        $data['owner_phone'] = $data['owner_phone'] ?? $building->owner_phone;
        $data['area_number'] = $data['area_number'] ?? $building->area_number;
        // Inherit project_id from the building so project page can query all apartments
        if ($building->project_id) {
            $data['project_id'] = $building->project_id;
        }

        $validator = Validator::make($data, [
            'title'          => 'required|string|max:255',
            'unit_number'    => 'nullable|string|max:50',
            'description'    => 'nullable|string',
            'price'          => 'required|numeric',
            'area'           => 'required|numeric',
            'type'           => 'required|string',
            'status'         => 'required|string',
            'rooms'          => 'nullable|integer',
            'bedrooms'       => 'nullable|integer',
            'bathrooms'      => 'nullable|integer',
            'balcony'        => 'nullable|boolean',
            'furnished'      => 'nullable|boolean',
            'floors'         => 'nullable|integer',
            'year_built'     => 'nullable|integer',
            'facing'         => 'nullable|string',
            'area_number'    => 'nullable|string',
            'owner_name'     => 'nullable|string',
            'owner_phone'    => 'nullable|string',
            'owner_id'       => 'nullable|integer',
            'images'         => 'nullable|array',
            'listing_status' => 'sometimes|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Validation error', 'errors' => $validator->errors()], 422);
        }

        try {
            $validated               = $validator->validated();
            
            // ── Validate fields against listing type allowed_fields ──
            $listingType = \App\Models\ListingType::where('name', $validated['type'])->first();
            if ($listingType && !empty($listingType->allowed_fields)) {
                $allowedFields = $listingType->allowed_fields;
                $restrictedFields = ['price', 'bedrooms', 'bathrooms', 'rooms', 'floors', 'facing', 
                                   'area_number', 'year_built', 'furnished', 'balcony', 'unit_number'];
                
                foreach ($restrictedFields as $field) {
                    // If field is submitted but not allowed for this type, clear it
                    if (isset($validated[$field]) && !in_array($field, $allowedFields)) {
                        unset($validated[$field]);
                        \Illuminate\Support\Facades\Log::info("Removed field '{$field}' not allowed for type '{$validated['type']}'");
                    }
                }
            }
            
            $validated['admin_id']   = $data['admin_id'];
            $validated['building_id'] = $building->id;
            $validated['lat']        = $building->lat;
            $validated['lng']        = $building->lng;
            $validated['city']       = $data['city'] ?? $building->city ?? '';
            $validated['country']    = $data['country'] ?? $building->country ?? '';
            $validated['district']   = $data['district'] ?? $building->district ?? '';
            $validated['full_address'] = $data['full_address'] ?? $building->full_address ?? '';
            $validated['owner_id']   = !empty($data['owner_id']) ? (int) $data['owner_id'] : null;
            // Inherit project_id from the building so listings are linked to the project
            if ($building->project_id) {
                $validated['project_id'] = $building->project_id;
            }

            $listing = Listing::create($validated);

            // Return the full building with all listings
            $building->load(['listings' => function ($q) {
                $q->with(['admin', 'salesHistory' => function ($sq) {
                    $sq->orderBy('sold_date', 'desc');
                }]);
            }, 'admin']);

            return response()->json($building, 201);
        } catch (\Exception $e) {
            Log::error('Building Listing Creation Error: ' . $e->getMessage() . ' | Stack: ' . $e->getTraceAsString());
            return response()->json(['message' => 'Server error while saving listing.'], 500);
        }
    }
}

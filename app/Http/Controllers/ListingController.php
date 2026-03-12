<?php

namespace App\Http\Controllers;

use App\Models\Listing;
use App\Models\ListingSalesHistory;
use App\Services\ListingService;
use Illuminate\Http\Request;

class ListingController extends Controller
{
    protected $listingService;

    public function __construct(ListingService $listingService)
    {
        $this->listingService = $listingService;
    }

    public function index(Request $request)
    {
        // Bump MySQL session sort buffer to handle large datasets
        \Illuminate\Support\Facades\DB::statement('SET SESSION sort_buffer_size = 67108864'); // 64MB

        $user  = $request->user();
        // Default search: only top-level buildings/houses
        // EXCEPT if they are archived/rented (so they show in archive)
        // OR if the user is explicitly searching for children of a listing/building
        $query = Listing::with(['admin', 'salesHistory' => function($q) {
            $q->orderBy('sold_date', 'desc');
        }, 'parentListing'])->withCount(['apartmentListings' => function($q) {
            $q->whereNotIn('listing_status', ['archived', 'rented']);
        }]);

        if ($request->filled('parent_listing_id')) {
            $query->where('parent_listing_id', $request->parent_listing_id);
        } elseif ($request->filled('building_id')) {
            $query->where('building_id', $request->building_id);
        } else {
            // Handle global listings (Main page or Archive page)
            $listingStatus = $request->input('listing_status');

            if ($listingStatus === 'available' || $request->boolean('root_only') || !$request->filled('listing_status')) {
                // RULE: Apartments MUST NOT appear in the main listings page as independent items.
                // This ensures that when a listing is restored (becomes available), it stays within its building dashboard.
                $query->whereNull('parent_listing_id')->whereNull('building_id');
                
                if (!$request->filled('listing_status')) {
                    $query->whereNotIn('listing_status', ['archived', 'rented']);
                }
            } else {
                // For the Archive page (listing_status=archived or rented), 
                // we allow apartments to be returned so the frontend can group them by building.
                // But we still hide them if no status is provided at all? No, that's covered above.
            }
        }

        $query->orderByDesc('id');

        // Regular admins only see their own listings
        // Use a more robust check: skip admin_id filter if we are specifically looking for children
        // of a building or parent listing, as we already have the specific IDs.
        if ($user && $user->role !== 'super_admin') {
            if (!$request->has('parent_listing_id') && !$request->has('building_id')) {
                $query->where('admin_id', $user->id);
            }
        }

        // Optional server-side filters
        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('city')) {
            $query->where('city', $request->city);
        }
        if ($request->filled('min_price')) {
            $query->where('price', '>=', (float) $request->min_price);
        }
        if ($request->filled('max_price')) {
            $query->where('price', '<=', (float) $request->max_price);
        }
        if ($request->filled('listing_status')) {
            $statusInput = $request->listing_status;
            if (str_contains($statusInput, ',')) {
                $query->whereIn('listing_status', explode(',', $statusInput));
            } else {
                $query->where('listing_status', $statusInput);
            }
        }
        if ($request->filled('search')) {
            $q = $request->search;
            $query->where(function ($sub) use ($q) {
                $sub->where('title',       'like', "%{$q}%")
                    ->orWhere('owner_name', 'like', "%{$q}%")
                    ->orWhere('city',       'like', "%{$q}%");
            });
        }

        // Paginate — default 100 per page, max 500 per request (unless -1)
        $requestPerPage = (int) $request->get('per_page', 100);
        $perPage = $requestPerPage === -1 ? 10000 : min($requestPerPage, 10000);
        $page    = max(1, (int) $request->get('page', 1));

        $total = $query->count();
        $items = (clone $query)->skip(($page - 1) * $perPage)->take($perPage)->get();

        return response()->json([
            'data'         => $items,
            'total'        => $total,
            'per_page'     => $perPage,
            'current_page' => $page,
            'last_page'    => (int) ceil($total / max(1, $perPage)),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->all();

        // Support camelCase → snake_case mapping from frontend
        foreach ([
            'ownerName'   => 'owner_name',
            'ownerPhone'  => 'owner_phone',
            'yearBuilt'   => 'year_built',
            'areaNumber'  => 'area_number',
            'addedBy'     => 'admin_id',
            'fullAddress' => 'full_address',
        ] as $camel => $snake) {
            if (isset($data[$camel]) && !isset($data[$snake])) {
                $data[$snake] = $data[$camel];
            }
        }

        // Always override admin_id with authenticated user
        $data['admin_id'] = $request->user()->id;

        $validator = \Illuminate\Support\Facades\Validator::make($data, [
            'title'          => 'required|string|max:255',
            'description'    => 'nullable|string',
            'price'          => (isset($data['type']) && $data['type'] === 'Building') ? 'nullable|numeric' : 'required|numeric',
            'area'           => 'required|numeric',
            'city'           => 'nullable|string',
            'country'        => 'nullable|string',
            'district'       => 'nullable|string',
            'full_address'   => 'nullable|string',
            'type'           => 'required|string',
            'status'         => 'required|string',
            'rooms'          => 'nullable|integer',
            'bedrooms'       => 'nullable|integer',
            'bathrooms'      => 'nullable|integer',
            'floors'         => 'nullable|integer',
            'year_built'     => 'nullable|integer',
            'facing'         => 'nullable|string',
            'area_number'    => 'nullable|string',
            'owner_name'     => 'required|string',
            'owner_phone'    => 'required|string',
            'lat'            => 'nullable|numeric',
            'lng'            => 'nullable|numeric',
            'images'         => 'nullable|array',
            'listing_status' => 'sometimes|string',
        ]);

        if ($validator->fails()) {
            \Illuminate\Support\Facades\Log::warning('Listing Validation Failed', $validator->errors()->toArray());
            return response()->json([
                'message' => 'Validation error',
                'errors'  => $validator->errors(),
            ], 422);
        }

        try {
            $validated               = $validator->validated();
            $validated['admin_id']   = $data['admin_id'];
            $listing                 = $this->listingService->createListing($validated);
            return response()->json($listing, 201);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Listing Creation Error: ' . $e->getMessage());
            return response()->json(['message' => 'Server error while saving listing.'], 500);
        }
    }

    public function show($id)
    {
        $listing = Listing::with(['admin', 'contracts', 'salesHistory' => function($q) {
            $q->orderBy('sold_date', 'desc');
        }, 'apartmentListings.contracts', 'apartmentListings.salesHistory'])->findOrFail($id);
        return response()->json($listing);
    }

    public function update(Request $request, $id)
    {
        $listing = Listing::findOrFail($id);
        $user    = $request->user();

        if ($user->role !== 'super_admin' && $listing->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        // Support camelCase → snake_case mapping from frontend (same as store)
        $data = $request->all();
        foreach ([
            'ownerName'   => 'owner_name',
            'ownerPhone'  => 'owner_phone',
            'yearBuilt'   => 'year_built',
            'areaNumber'  => 'area_number',
            'fullAddress' => 'full_address',
        ] as $camel => $snake) {
            if (isset($data[$camel]) && !isset($data[$snake])) {
                $data[$snake] = $data[$camel];
            }
        }

        $validator = \Illuminate\Support\Facades\Validator::make($data, [
            'title'          => 'sometimes|required|string|max:255',
            'description'    => 'sometimes|nullable|string',
            'price'          => 'sometimes|required|numeric',
            'area'           => 'sometimes|required|numeric',
            'city'           => 'sometimes|nullable|string',
            'country'        => 'sometimes|nullable|string',
            'district'       => 'sometimes|nullable|string',
            'full_address'   => 'sometimes|nullable|string',
            'type'           => 'sometimes|required|string',
            'status'         => 'sometimes|required|string',
            'rooms'          => 'sometimes|nullable|integer',
            'bedrooms'       => 'sometimes|nullable|integer',
            'bathrooms'      => 'sometimes|nullable|integer',
            'floors'         => 'sometimes|nullable|integer',
            'year_built'     => 'sometimes|nullable|integer',
            'facing'         => 'sometimes|nullable|string',
            'area_number'    => 'sometimes|nullable|string',
            'owner_name'     => 'sometimes|required|string',
            'owner_phone'    => 'sometimes|required|string',
            'lat'            => 'sometimes|nullable|numeric',
            'lng'            => 'sometimes|nullable|numeric',
            'images'         => 'sometimes|nullable|array',
            'listing_status' => 'sometimes|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation error',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $validatedData = $validator->validated();
        
        // SALES HISTORY TRACKING
        // When archiving a listing (listing_status = 'archived'), automatically save buyer info
        // to listing_sales_history table. This creates a permanent record of each sale.
        // Multiple sales are supported: Archive → Restore → Archive creates 2 history records.
        // Sales history is NEVER deleted when restoring, only when the entire listing is deleted.
        if (isset($validatedData['listing_status']) && $validatedData['listing_status'] === 'archived') {
            // Use the new owner info if provided, otherwise use current listing data
            $ownerName = $validatedData['owner_name'] ?? $listing->owner_name;
            $ownerPhone = $validatedData['owner_phone'] ?? $listing->owner_phone;
            $soldPrice = $validatedData['price'] ?? $listing->price;
            
            if ($ownerName && $ownerPhone && $soldPrice) {
                ListingSalesHistory::create([
                    'listing_id' => $listing->id,
                    'owner_name' => $ownerName,
                    'owner_phone' => $ownerPhone,
                    'sold_price' => $soldPrice,
                    'sold_date' => now()->toDateString(),
                ]);
            }
        }

        $listing->update($validatedData);
        $listing->refresh();

        // ──────────────────────────────────────────────
        // BUILDING APARTMENT STATUS SYNCRONIZATION
        // ──────────────────────────────────────────────
        if (isset($validatedData['listing_status']) && $listing->parent_listing_id) {
            $parent = \App\Models\Listing::find($listing->parent_listing_id);
            if ($parent) {
                if ($validatedData['listing_status'] === 'available') {
                    // If an apartment is restored to 'available', ensure the building is 'available' too
                    if (in_array($parent->listing_status, ['archived', 'rented'])) {
                        $parent->update(['listing_status' => 'available']);
                    }
                } else if (in_array($validatedData['listing_status'], ['archived', 'rented'])) {
                    // If an apartment is archived/rented, check if ALL apartments are now archived/rented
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

        return response()->json($listing);
    }

    public function destroy(Request $request, $id)
    {
        $listing = Listing::findOrFail($id);
        $user    = $request->user();

        if ($user->role !== 'super_admin' && $listing->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $listing->delete();
        return response()->json(['message' => 'Listing deleted successfully']);
    }

    /* ────────────────────────────────────────────
     *  BUILDING APARTMENTS (Real Listings)
     * ──────────────────────────────────────────── */

    /**
     * Add an apartment to a Building-type listing.
     * Creates a REAL listing with parent_listing_id pointing to the building.
     */
    public function addApartment(Request $request, $id)
    {
        $listing = Listing::findOrFail($id);
        $user    = $request->user();

        if ($user->role !== 'super_admin' && $listing->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        if ($listing->type !== 'Building') {
            return response()->json(['message' => 'Apartments can only be added to Building type listings.'], 422);
        }

        $data = $request->validate([
            'name'        => 'required|string|max:255',
            'unit_number' => 'nullable|string|max:50',
            'floor'       => 'nullable|integer',
            'price'       => 'required|numeric',
            'area'        => 'required|numeric',
            'rooms'       => 'nullable|integer',
            'bedrooms'    => 'nullable|integer',
            'bathrooms'   => 'nullable|integer',
            'balcony'     => 'nullable|boolean',
            'furnished'   => 'nullable|boolean',
            'status'      => 'required|string|in:Sale,Rent',
            'ownerName'   => 'nullable|string',
            'ownerPhone'  => 'nullable|string',
            'description' => 'nullable|string',
            'images'      => 'nullable|array',
        ]);

        // Create a real listing record for the apartment
        $apartment = Listing::create([
            'admin_id'          => $user->id,
            'parent_listing_id' => $listing->id,
            'title'             => $data['name'],
            'unit_number'       => $data['unit_number'] ?? null,
            'description'       => $data['description'] ?? '',
            'price'             => (float) $data['price'],
            'area'              => (float) $data['area'],
            'city'              => $listing->city,
            'country'           => $listing->country,
            'district'          => $listing->district,
            'full_address'      => $listing->full_address,
            'type'              => 'Apartment',
            'status'            => $data['status'],
            'rooms'             => $data['rooms'] ?? 0,
            'bedrooms'          => $data['bedrooms'] ?? 0,
            'bathrooms'         => $data['bathrooms'] ?? 0,
            'balcony'           => $data['balcony'] ?? false,
            'furnished'         => $data['furnished'] ?? false,
            'floors'            => $data['floor'] ?? 0,
            'year_built'        => $listing->year_built,
            'facing'            => $listing->facing,
            'area_number'       => $listing->area_number,
            'owner_name'        => $data['ownerName'] ?? $listing->owner_name,
            'owner_phone'       => $data['ownerPhone'] ?? $listing->owner_phone,
            'lat'               => $listing->lat,
            'lng'               => $listing->lng,
            'images'            => $data['images'] ?? [],
            'listing_status'    => 'available',
        ]);

        // If the parent building was archived, adding a new available apartment must restore the building
        if (in_array($listing->listing_status, ['archived', 'rented'])) {
            $listing->update(['listing_status' => 'available']);
            $listing->refresh();
        }

        // Return the building with all its apartment listings
        $listing->load(['apartmentListings.contracts', 'apartmentListings.salesHistory']);
        return response()->json($listing, 201);
    }

    /**
     * Get all apartment listings for a Building-type listing.
     */
    public function getApartments($id)
    {
        $listing = Listing::with(['apartmentListings.contracts', 'apartmentListings.salesHistory'])->findOrFail($id);
        return response()->json($listing->apartmentListings);
    }

    /**
     * Remove an apartment listing from a building.
     */
    public function removeApartment(Request $request, $id, $aptId)
    {
        $listing = Listing::findOrFail($id);
        $user    = $request->user();

        if ($user->role !== 'super_admin' && $listing->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $apartment = Listing::where('id', $aptId)
            ->where('parent_listing_id', $id)
            ->first();

        if (!$apartment) {
            return response()->json(['message' => 'Apartment not found.'], 404);
        }

        $apartment->delete();

        // If removing this apartment leaves the building with 0 active apartments, archive the building
        $activeCount = Listing::where('parent_listing_id', $listing->id)
            ->whereNotIn('listing_status', ['archived', 'rented'])
            ->count();
            
        if ($activeCount === 0) {
            $listing->update(['listing_status' => 'archived']);
        }

        $listing->load(['apartmentListings.contracts', 'apartmentListings.salesHistory']);
        return response()->json($listing);
    }
}
        $listing->load(['apartmentListings.contracts', 'apartmentListings.salesHistory']);
        return response()->json($listing);
    }
}

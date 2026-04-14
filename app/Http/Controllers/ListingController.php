<?php

namespace App\Http\Controllers;

use App\Models\Listing;
use App\Models\ListingSalesHistory;
use App\Models\Favorite;
use App\Services\ListingService;
use App\Services\Managers\ListingManagerService;
use Illuminate\Http\Request;

class ListingController extends Controller
{
    protected $listingService;
    protected ListingManagerService $listingManager;

    public function __construct(ListingService $listingService, ListingManagerService $listingManager)
    {
        $this->listingService = $listingService;
        $this->listingManager = $listingManager;
    }

    public function index(Request $request)
    {
        try {
            // Bump MySQL session sort buffer to handle large datasets
            if (\Illuminate\Support\Facades\DB::getDriverName() === 'mysql') {
                \Illuminate\Support\Facades\DB::statement('SET SESSION sort_buffer_size = 67108864');
            }

            $user  = $request->user();
        // Default search: only top-level buildings/houses
        // EXCEPT if they are archived/rented (so they show in archive)
        // OR if the user is explicitly searching for children of a listing/building
        $query = Listing::with(['admin', 'owner', 'salesHistory' => function($q) {
            $q->orderBy('sold_date', 'desc');
        }, 'parentListing', 'sellerOwner', 'apartmentListings' => function($q) {
            $q->with(['salesHistory' => function($sq) {
                $sq->orderBy('sold_date', 'desc');
            }]);
        }, 'contracts' => function($q) {
            $q->where('is_hidden', false);
        }])->withCount(['apartmentListings', 'apartmentListings as active_apartment_listings_count' => function($q) {
            $q->where(function($sub) {
                $sub->where('listing_status', 'available')->orWhereNull('listing_status');
            });
        }, 'apartmentListings as archived_apartment_listings_count' => function($q) {
            $q->whereIn('listing_status', ['archived', 'rented']);
        }]);

        // CRITICAL: Strict project data isolation
        // Project listings must ONLY appear within their respective project pages.
        // The /listings endpoint ALWAYS excludes project data unless a specific project_id is requested.
        // Exception: when fetching children of a specific parent/building, project isolation is skipped
        // because child listings inherit project_id from their parent and are already scoped by relationship.
        if ($request->filled('project_id')) {
            $query->where('project_id', $request->get('project_id'));
        } elseif (!$request->has('parent_listing_id') && !$request->has('building_id')) {
            $query->whereNull('project_id');
        }

        if ($request->has('include_all') || $request->has('parent_listing_id') || $request->has('building_id') || $request->filled('listing_status')) {
            // No orphan filter if specifically requested, searching children, or filtering by status (e.g. archive)
            // DEFAULT: Hide archived/rented for child listings unless explicitly requesting them
            if (!$request->filled('listing_status') && !$request->has('include_all') && ($request->has('parent_listing_id') || $request->has('building_id'))) {
                $query->available();
            }
        } else {
            // Always show only top-level (non-child) listings in the main list by default
            // Also exclude listings that belong inside a physical building (building_id set)
            $query->topLevel();

            // If listing_status is NOT explicitly provided, default to showing only available
            if (!$request->filled('listing_status')) {
                $query->available();
            }
        }

        $query->orderByDesc('id');

        // Regular admins only see their own listings
        // Skip admin_id filter when:
        //   - looking for children of a building/parent listing (specific IDs)
        //   - filtering by owner_id (owner profile page shows ALL system data for that owner)
        if ($user && $user->role !== 'super_admin') {
            if (!$request->has('parent_listing_id') && !$request->has('building_id')
                && !$request->filled('owner_id')) {
                $query->where('admin_id', $user->id);
            }
        }

        // Parent filter if not include_all
        if (!$request->has('include_all')) {
            if ($request->filled('parent_listing_id')) {
                $query->where('parent_listing_id', $request->parent_listing_id);
            } elseif ($request->filled('building_id')) {
                $query->where('building_id', $request->building_id);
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
            $statuses = explode(',', $request->listing_status);
            if (in_array('available', $statuses)) {
                // 'available' should also match NULL listing_status (newly created listings)
                $query->where(function ($q) use ($statuses) {
                    $q->whereIn('listing_status', $statuses)->orWhereNull('listing_status');
                });
            } elseif (count($statuses) > 1) {
                $query->whereIn('listing_status', $statuses);
            } else {
                $query->where('listing_status', $statuses[0]);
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

        // Filter by owner_id (for owner profile page)
        // Matches by FK owner_id, OR by seller_owner_id (the other party in a sale/rent archive),
        // OR by owner_name+owner_phone for listings created before the owner system.
        if ($request->filled('owner_id')) {
            $hasOwnerIdCol   = \Illuminate\Support\Facades\Schema::hasColumn('listings', 'owner_id');
            $hasSellerIdCol  = \Illuminate\Support\Facades\Schema::hasColumn('listings', 'seller_owner_id');
            $ownerRecord = null;
            try {
                $ownerRecord = \App\Models\Owner::find($request->owner_id);
            } catch (\Exception $e) {
                // owners table may not exist yet
            }

            if ($ownerRecord) {
                $phones = array_values(array_unique(array_filter([
                    $ownerRecord->phone, $ownerRecord->phone2, $ownerRecord->default_phone
                ])));
                $query->where(function ($q) use ($request, $ownerRecord, $phones, $hasOwnerIdCol, $hasSellerIdCol) {
                    // Match by primary FK (if column exists)
                    if ($hasOwnerIdCol) {
                        $q->where('owner_id', $request->owner_id);
                    }
                    // Also match seller_owner_id so the secondary party sees the archived listing
                    if ($hasSellerIdCol) {
                        $q->orWhere('seller_owner_id', $request->owner_id);
                    }
                    // OR match by name + any of the owner's phones (legacy support)
                    if (!empty($phones)) {
                        $q->orWhere(function ($sub) use ($ownerRecord, $phones) {
                            $sub->where('owner_name', $ownerRecord->name)
                                ->whereIn('owner_phone', $phones);
                        });
                    }
                });
            } elseif ($hasOwnerIdCol) {
                $query->where(function ($q) use ($request, $hasSellerIdCol) {
                    $q->where('owner_id', $request->owner_id);
                    if ($hasSellerIdCol) {
                        $q->orWhere('seller_owner_id', $request->owner_id);
                    }
                });
            }
        }

        // Paginate — default all, no limit when per_page=-1
        $requestPerPage = (int) $request->get('per_page', -1);
        $total = $query->count();

        if ($requestPerPage === -1) {
            $items = $query->get();
            $perPage = $total;
            $page = 1;
        } else {
            $perPage = $requestPerPage;
            $page    = max(1, (int) $request->get('page', 1));
            $items = (clone $query)->skip(($page - 1) * $perPage)->take($perPage)->get();
        }

        // Append is_favorite for the authenticated user
        $adminId = $user ? $user->id : null;
        if ($adminId) {
            $allIds = $items->pluck('id')->toArray();
            // Also collect child apartment IDs
            foreach ($items as $item) {
                if ($item->relationLoaded('apartmentListings')) {
                    foreach ($item->apartmentListings as $apt) {
                        $allIds[] = $apt->id;
                    }
                }
            }
            $favIds = Favorite::where('admin_id', $adminId)
                ->whereIn('listing_id', $allIds)
                ->pluck('listing_id')
                ->toArray();
            foreach ($items as $item) {
                $item->is_favorite = in_array($item->id, $favIds);
                if ($item->relationLoaded('apartmentListings')) {
                    foreach ($item->apartmentListings as $apt) {
                        $apt->is_favorite = in_array($apt->id, $favIds);
                    }
                }
            }
        }

            return response()->json([
                'data'         => $items,
                'total'        => $total,
                'per_page'     => $perPage,
                'current_page' => $page,
                'last_page'    => (int) ceil($total / max(1, $perPage)),
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('ListingController@index Error: ' . $e->getMessage(), [
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'error' => 'Failed to fetch listings',
                'message' => config('app.debug') ? $e->getMessage() : 'Internal server error',
                'file' => config('app.debug') ? $e->getFile() : null,
                'line' => config('app.debug') ? $e->getLine() : null,
            ], 500);
        }
    }

    public function store(Request $request)
    {
        $data = $request->all();

        // Support camelCase → snake_case mapping from frontend
        foreach ([
            'ownerName'       => 'owner_name',
            'ownerPhone'      => 'owner_phone',
            'ownerId'         => 'owner_id',
            'yearBuilt'       => 'year_built',
            'areaNumber'      => 'area_number',
            'addedBy'         => 'admin_id',
            'fullAddress'     => 'full_address',
            'projectId'       => 'project_id',
            'listingTypeId'   => 'listing_type_id',
            'parentListingId' => 'parent_listing_id',
            'unitNumber'      => 'unit_number',
        ] as $camel => $snake) {
            if (isset($data[$camel]) && !isset($data[$snake])) {
                $data[$snake] = $data[$camel];
            }
        }

        // Always override admin_id with authenticated user
        $data['admin_id'] = $request->user()->id;

        // If owner_id is provided, populate owner_name / owner_phone from the owner profile
        if (!empty($data['owner_id'])) {
            $owner = \App\Models\Owner::find($data['owner_id']);
            if ($owner) {
                $data['owner_name']  = $owner->name;
                $data['owner_phone'] = $owner->phone ?? '';
            }
        }

        // listing_type_id → auto-fill the legacy `type` string for backward compatibility
        if (!empty($data['listing_type_id'])) {
            $lt = \App\Models\ListingType::find($data['listing_type_id']);
            if ($lt) {
                $data['type'] = $lt->name;
            }
        }

        // owner_name/owner_phone are required — either typed directly or resolved from owner_id
        $ownerRequired = empty($data['owner_id']) ? 'required|string' : 'nullable|string';

        $validator = \Illuminate\Support\Facades\Validator::make($data, [
            'title'          => 'required|string|max:255',
            'description'    => 'nullable|string',
            'price'          => (isset($data['type']) && $data['type'] === 'Building') ? 'nullable|numeric|min:0' : 'required|numeric|min:0',
            'area'           => 'required|numeric|min:0',
            'city'           => 'nullable|string',
            'country'        => 'nullable|string',
            'district'       => 'nullable|string',
            'full_address'   => 'nullable|string',
            'type'           => 'required|string',
            'status'         => 'required|string',
            'rooms'          => 'nullable|integer|min:0',
            'bedrooms'       => 'nullable|integer|min:0',
            'bathrooms'      => 'nullable|integer|min:0',
            'floors'         => 'nullable|integer|min:0',
            'year_built'     => 'nullable|integer|min:1000|max:2100',
            'facing'         => 'nullable|string',
            'area_number'    => 'nullable|string',
            'owner_id'       => 'nullable|integer' . (\Illuminate\Support\Facades\Schema::hasTable('owners') ? '|exists:owners,id' : ''),
            'owner_name'     => $ownerRequired,
            'owner_phone'    => $ownerRequired,
            'lat'            => 'nullable|numeric',
            'lng'            => 'nullable|numeric',
            'images'          => 'nullable|array',
            'listing_status'  => 'sometimes|string',
            'project_id'      => 'sometimes|nullable|integer|exists:projects,id',
            'listing_type_id' => 'sometimes|nullable|integer|exists:listing_types,id',
            'parent_listing_id' => 'sometimes|nullable|integer|exists:listings,id',
            'unit_number'     => 'sometimes|nullable|string|max:50',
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
            
            // ── Validate fields against listing type allowed_fields ──
            $listingType = \App\Models\ListingType::where('name', $validated['type'])->first();
            if ($listingType && !empty($listingType->allowed_fields)) {
                $allowedFields = $listingType->allowed_fields;
                $restrictedFields = ['price', 'bedrooms', 'bathrooms', 'rooms', 'floors', 'facing', 
                                   'area_number', 'year_built', 'furnished', 'balcony', 'unit_number'];
                // Integer fields that have NOT NULL DB columns — default to 0 instead of null
                $integerDefaults = ['rooms' => 0, 'bedrooms' => 0, 'bathrooms' => 0, 'floors' => 0, 'price' => 0];
                
                foreach ($restrictedFields as $field) {
                    // If field is not allowed for this type, set integer fields to 0 (not null) and clear others
                    if (!in_array($field, $allowedFields)) {
                        if (array_key_exists($field, $integerDefaults)) {
                            $validated[$field] = $integerDefaults[$field];
                        } else {
                            unset($validated[$field]);
                        }
                    }
                }
            }
            
            $validated['admin_id']   = $data['admin_id'];
            // Ensure denormalized name/phone are always set even when resolved from owner_id
            if (!empty($data['owner_name'])) $validated['owner_name'] = $data['owner_name'];
            if (!empty($data['owner_phone'])) $validated['owner_phone'] = $data['owner_phone'];
            // Ensure NOT NULL integer columns always have a default value
            foreach (['rooms' => 0, 'bedrooms' => 0, 'bathrooms' => 0, 'floors' => 0, 'price' => 0] as $col => $default) {
                if (!isset($validated[$col]) || $validated[$col] === null) {
                    $validated[$col] = $default;
                }
            }
            $listing                 = $this->listingManager->createListing($validated);

            // Auto-link owner to project when listing is inside a project
            if (!empty($validated['project_id']) && !empty($validated['owner_id'])) {
                /** @var \App\Models\Owner|null $owner */
                $owner = \App\Models\Owner::find($validated['owner_id']);
                if ($owner) {
                    $owner->projects()->syncWithoutDetaching([$validated['project_id']]);
                }
            }

            return response()->json($listing, 201);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Listing Creation Error: ' . $e->getMessage());
            return response()->json(['message' => 'Server error while saving listing.'], 500);
        }
    }

    public function show($id)
    {
        $listing = Listing::with(['admin', 'owner', 'sellerOwner', 'contracts', 'salesHistory' => function($q) {
            $q->orderBy('sold_date', 'desc');
        }, 'apartmentListings.contracts', 'apartmentListings.salesHistory'])->findOrFail($id);

        // Append is_favorite
        $user = request()->user();
        if ($user) {
            $allIds = [$listing->id];
            foreach ($listing->apartmentListings as $apt) {
                $allIds[] = $apt->id;
            }
            $favIds = Favorite::where('admin_id', $user->id)->whereIn('listing_id', $allIds)->pluck('listing_id')->toArray();
            $listing->is_favorite = in_array($listing->id, $favIds);
            foreach ($listing->apartmentListings as $apt) {
                $apt->is_favorite = in_array($apt->id, $favIds);
            }
        }

        return response()->json($listing);
    }

    public function update(Request $request, $id)
    {
        $listing = Listing::findOrFail($id);
        $user    = $request->user();

        if ($listing->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        // Support camelCase → snake_case mapping from frontend (same as store)
        $data = $request->all();
        foreach ([
            'ownerName'      => 'owner_name',
            'ownerPhone'     => 'owner_phone',
            'ownerId'        => 'owner_id',
            'sellerOwnerId'  => 'seller_owner_id',
            'yearBuilt'      => 'year_built',
            'areaNumber'     => 'area_number',
            'fullAddress'    => 'full_address',
            'projectId'      => 'project_id',
            'listingTypeId'  => 'listing_type_id',
        ] as $camel => $snake) {
            if (isset($data[$camel]) && !isset($data[$snake])) {
                $data[$snake] = $data[$camel];
            }
        }

        // listing_type_id → sync legacy `type` string
        if (!empty($data['listing_type_id'])) {
            $lt = \App\Models\ListingType::find($data['listing_type_id']);
            if ($lt) {
                $data['type'] = $lt->name;
            }
        }

        // If owner_id is provided, resolve owner_name / owner_phone from the owner profile
        if (!empty($data['owner_id'])) {
            $owner = \App\Models\Owner::find($data['owner_id']);
            if ($owner) {
                $data['owner_name']  = $owner->name;
                $data['owner_phone'] = $owner->phone ?? '';
            }
        }

        $validator = \Illuminate\Support\Facades\Validator::make($data, [
            'title'          => 'sometimes|required|string|max:255',
            'description'    => 'sometimes|nullable|string',
            'price'          => 'sometimes|required|numeric|min:0',
            'area'           => 'sometimes|required|numeric|min:0',
            'city'           => 'sometimes|nullable|string',
            'country'        => 'sometimes|nullable|string',
            'district'       => 'sometimes|nullable|string',
            'full_address'   => 'sometimes|nullable|string',
            'type'           => 'sometimes|required|string',
            'status'         => 'sometimes|required|string',
            'rooms'          => 'sometimes|nullable|integer|min:0',
            'bedrooms'       => 'sometimes|nullable|integer|min:0',
            'bathrooms'      => 'sometimes|nullable|integer|min:0',
            'floors'         => 'sometimes|nullable|integer|min:0',
            'year_built'     => 'sometimes|nullable|integer|min:1000|max:2100',
            'facing'         => 'sometimes|nullable|string',
            'area_number'    => 'sometimes|nullable|string',
            'owner_id'        => 'sometimes|nullable|integer' . (\Illuminate\Support\Facades\Schema::hasTable('owners') ? '|exists:owners,id' : ''),
            'seller_owner_id' => 'sometimes|nullable|integer' . (\Illuminate\Support\Facades\Schema::hasTable('owners') ? '|exists:owners,id' : ''),
            'owner_name'      => 'sometimes|required|string',
            'owner_phone'     => 'sometimes|required|string',
            'lat'             => 'sometimes|nullable|numeric',
            'lng'             => 'sometimes|nullable|numeric',
            'images'          => 'sometimes|nullable|array',
            'listing_status'  => 'sometimes|string',
            'project_id'      => 'sometimes|nullable|integer|exists:projects,id',
            'listing_type_id' => 'sometimes|nullable|integer|exists:listing_types,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation error',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $validatedData = $validator->validated();
        
        $hasSellerIdCol = \Illuminate\Support\Facades\Schema::hasColumn('listings', 'seller_owner_id');

        // ── SALE ARCHIVE: auto-capture original owner as seller_owner_id ──────────────────────
        // When a listing is being archived (sold) and owner_id is changing to the buyer,
        // save the original owner as seller_owner_id so both parties can see it in their archive.
        if (
            $hasSellerIdCol &&
            isset($validatedData['listing_status']) &&
            $validatedData['listing_status'] === 'archived' &&
            isset($validatedData['owner_id']) &&
            (string) $validatedData['owner_id'] !== (string) $listing->owner_id &&
            $listing->owner_id
        ) {
            $validatedData['seller_owner_id'] = $listing->owner_id;
        }

        // ── RESTORE: clear seller_owner_id ──────────────────────────────────────────────────
        if ($hasSellerIdCol && isset($validatedData['listing_status']) && $validatedData['listing_status'] === 'available') {
            // For RENT archives: Keep owner_name and owner_phone (they're the landlord)
            // For SALE archives: Allow updating to new owner
            if ($listing->listing_status === 'rented') {
                // RENT restore: Don't change owner info — landlord stays the same
                unset($validatedData['owner_name']);
                unset($validatedData['owner_phone']);
            }
            $validatedData['seller_owner_id'] = null;
        }

        // SALES HISTORY TRACKING
        // When archiving or renting a listing, automatically save buyer/renter info
        // to listing_sales_history table. This creates a permanent record of each transaction.
        // Multiple sales are supported: Archive → Restore → Archive creates 2 history records.
        // Sales history is NEVER deleted when restoring, only when the entire listing is deleted.
        if (isset($validatedData['listing_status']) && in_array($validatedData['listing_status'], ['archived', 'rented'])) {
            if ($validatedData['listing_status'] === 'rented') {
                // For RENT: history name = TENANT (stored in seller_owner_id)
                // The listing's owner_name stays as the LANDLORD; we look up the tenant.
                $tenantId = $validatedData['seller_owner_id'] ?? ($data['seller_owner_id'] ?? null);
                $tenantOwner = $tenantId ? \App\Models\Owner::find($tenantId) : null;
                $ownerName  = $tenantOwner ? $tenantOwner->name  : ($validatedData['owner_name']  ?? $listing->owner_name);
                $ownerPhone = $tenantOwner
                    ? ($tenantOwner->phone ?? $tenantOwner->default_phone ?? '')
                    : ($validatedData['owner_phone'] ?? $listing->owner_phone);
            } else {
                // For SALE: history name = BUYER (owner_id was changed to buyer)
                // Look up the buyer from the Owner model first
                $buyerId = $validatedData['owner_id'] ?? null;
                $buyerOwner = $buyerId ? \App\Models\Owner::find($buyerId) : null;
                if ($buyerOwner) {
                    $ownerName  = $buyerOwner->name;
                    $ownerPhone = $buyerOwner->phone ?? $buyerOwner->default_phone ?? '';
                } else {
                    // Fallback to request data if no owner record found
                    $ownerName  = $validatedData['owner_name']  ?? $listing->owner_name;
                    $ownerPhone = $validatedData['owner_phone'] ?? $listing->owner_phone;
                }
            }
            $soldPrice = $validatedData['price'] ?? $listing->price;
            $contractNumber = $data['contract_number'] ?? $data['contractNumber'] ?? null;
            $transactionType = $validatedData['listing_status'] === 'rented' ? 'rent' : 'sale';

            if ($ownerName && $soldPrice) {
                ListingSalesHistory::create([
                    'listing_id'      => $listing->id,
                    'owner_name'      => $ownerName,
                    'owner_phone'     => $ownerPhone ?? '',
                    'sold_price'      => $soldPrice,
                    'sold_date'       => now()->toDateString(),
                    'contract_number' => $contractNumber,
                    'transaction_type'=> $transactionType,
                ]);
            }
        }

        $listing->update($validatedData);
        $listing->load('owner', 'salesHistory', 'sellerOwner', 'parentListing', 'contracts');

        // ──────────────────────────────────────────────
        // OWNER → PROJECT SYNC ON ARCHIVE / RENT
        // ──────────────────────────────────────────────
        // Mirrors ContractController: when a listing is archived (sold) or rented,
        // BOTH parties must be linked to the listing's project so they immediately
        // appear in the project owners panel and see the listing in their archive tabs.
        //   • Primary owner  (owner_id)        = buyer in a sale / landlord in a rental
        //   • Secondary owner (seller_owner_id) = original seller / tenant
        if (
            isset($validatedData['listing_status']) &&
            in_array($validatedData['listing_status'], ['archived', 'rented']) &&
            $listing->project_id
        ) {
            $projectId = $listing->project_id;

            if ($listing->owner_id) {
                /** @var \App\Models\Owner|null $primaryOwner */
                $primaryOwner = \App\Models\Owner::find($listing->owner_id);
                if ($primaryOwner) {
                    $primaryOwner->projects()->syncWithoutDetaching([$projectId]);
                }
            }

            if ($listing->seller_owner_id) {
                /** @var \App\Models\Owner|null $secondaryOwner */
                $secondaryOwner = \App\Models\Owner::find($listing->seller_owner_id);
                if ($secondaryOwner) {
                    $secondaryOwner->projects()->syncWithoutDetaching([$projectId]);
                }
            }
        }

        // ──────────────────────────────────────────────
        // BUILDING SYNC ON RESTORE
        // ──────────────────────────────────────────────
        // If an apartment is restored (set to 'available'), ensure its parent building
        // is also marked as 'available' so it reappears in the active listings.
        if (isset($validatedData['listing_status']) && $validatedData['listing_status'] === 'available' && $listing->parent_listing_id) {
            $parent = Listing::find($listing->parent_listing_id);
            if ($parent) {
                if ($parent->listing_status === 'archived' || $parent->listing_status === 'rented') {
                    Listing::where('id', $parent->id)->update(['listing_status' => 'available']);
                }
            }
        }

        // Activity logging via manager service (non-blocking)
        try {
            $this->listingManager->updateListing($user->id, $listing->id, $validatedData);
            if (isset($validatedData['listing_status'])) {
                $this->listingManager->logStatusChanged(
                    $listing->id,
                    $listing->getOriginal('listing_status') ?? 'available',
                    $validatedData['listing_status'],
                    ['triggered_by' => 'manual_update']
                );
            }
        } catch (\Throwable $logError) {
            // Non-blocking
        }

        return response()->json($listing);
    }

    public function destroy(Request $request, $id)
    {
        $listing = Listing::findOrFail($id);
        $user    = $request->user();

        if ($listing->admin_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $listing->delete();

        // Activity logging via manager service (non-blocking)
        try {
            $this->listingManager->deleteListing($user->id, $id);
        } catch (\Throwable $logError) {
            // Non-blocking
        }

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
            'type'        => 'nullable|string|max:100',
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
            'owner_id'    => 'nullable|integer',
            'description' => 'nullable|string',
            'images'      => 'nullable|array',
        ]);

        // Resolve type name and listing_type_id
        $typeName = $data['type'] ?? 'Apartment';
        $listingType = \App\Models\ListingType::where('name', $typeName)->first();
        $listingTypeId = $listingType ? $listingType->id : null;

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
            'type'              => $typeName,
            'listing_type_id'   => $listingTypeId,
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
            'owner_id'          => !empty($data['owner_id']) ? (int) $data['owner_id'] : null,
            'lat'               => $listing->lat,
            'lng'               => $listing->lng,
            'images'            => $data['images'] ?? [],
            'listing_status'    => 'available',
        ]);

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
        $apartments = $listing->apartmentListings;

        // Append is_favorite
        $user = request()->user();
        if ($user && $apartments->isNotEmpty()) {
            $favIds = Favorite::where('admin_id', $user->id)->whereIn('listing_id', $apartments->pluck('id'))->pluck('listing_id')->toArray();
            foreach ($apartments as $apt) {
                $apt->is_favorite = in_array($apt->id, $favIds);
            }
        }

        return response()->json($apartments);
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

        $listing->load(['apartmentListings.contracts', 'apartmentListings.salesHistory']);
        return response()->json($listing);
    }
}

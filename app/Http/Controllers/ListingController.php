<?php

namespace App\Http\Controllers;

use App\Models\Listing;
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
        // Use orderByDesc('id') — uses PRIMARY KEY index, no sort buffer needed
        $query = Listing::with('admin')->orderByDesc('id');

        // Regular admins only see their own listings
        if ($user && $user->role !== 'super_admin') {
            $query->where('admin_id', $user->id);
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
            $query->where('listing_status', $request->listing_status);
        }
        if ($request->filled('search')) {
            $q = $request->search;
            $query->where(function ($sub) use ($q) {
                $sub->where('title',       'like', "%{$q}%")
                    ->orWhere('owner_name', 'like', "%{$q}%")
                    ->orWhere('city',       'like', "%{$q}%");
            });
        }

        // Paginate — default 100 per page, max 500 per request
        $perPage = min((int) $request->get('per_page', 100), 500);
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
            'price'          => 'required|numeric',
            'area'           => 'required|numeric',
            'city'           => 'required|string',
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
        $listing = Listing::with('admin', 'contracts')->findOrFail($id);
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
            'city'           => 'sometimes|required|string',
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

        $listing->update($validator->validated());
        $listing->refresh();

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
}

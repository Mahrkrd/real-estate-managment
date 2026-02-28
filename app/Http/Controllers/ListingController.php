<?php

namespace App\Http\Controllers;

use App\Models\Listing;
use App\Services\ListingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ListingController extends Controller
{
    protected $listingService;

    public function __construct(ListingService $listingService)
    {
        $this->listingService = $listingService;
    }

    public function index(Request $request)
    {
        $query = Listing::with('admin');

        if ($request->has(['min_price', 'max_price']) || $request->has('type')) {
            return $this->listingService->searchListings($request->all());
        }

        return $query->latest()->limit(500)->get();
    }

    public function store(Request $request)
    {
        // Support both camelCase (frontend) and snake_case (backend)
        $data = $request->all();
        $mappings = [
            'ownerName' => 'owner_name',
            'ownerPhone' => 'owner_phone',
            'yearBuilt' => 'year_built',
            'areaNumber' => 'area_number',
            'addedBy' => 'admin_id',
            'fullAddress' => 'full_address',
        ];

        foreach ($mappings as $camel => $snake) {
            if (isset($data[$camel]) && !isset($data[$snake])) {
                $data[$snake] = $data[$camel];
            }
        }

        // Put primary key back to admin_id if still missing
        if (!isset($data['admin_id'])) {
            $data['admin_id'] = $request->user()->id ?? 1;
        }

        try {
            // Perform validation on the mapped data
            $validator = \Illuminate\Support\Facades\Validator::make($data, [
                'title' => 'required|string|max:255',
                'description' => 'nullable|string',
                'price' => 'required|numeric',
                'area' => 'required|numeric',
                'city' => 'required|string',
                'country' => 'nullable|string',
                'district' => 'nullable|string',
                'full_address' => 'nullable|string',
                'type' => 'required|string',
                'status' => 'required|string',
                'rooms' => 'integer',
                'bedrooms' => 'integer',
                'bathrooms' => 'integer',
                'floors' => 'integer',
                'year_built' => 'nullable|integer',
                'facing' => 'nullable|string',
                'area_number' => 'nullable|string',
                'owner_name' => 'required|string',
                'owner_phone' => 'required|string',
                'lat' => 'nullable|numeric',
                'lng' => 'nullable|numeric',
                'images' => 'nullable|array',
                'listing_status' => 'sometimes|string',
            ]);

            if ($validator->fails()) {
                \Illuminate\Support\Facades\Log::warning('Listing Validation Failed', $validator->errors()->toArray());
                return response()->json(['message' => 'Validation error', 'errors' => $validator->errors()], 422);
            }

            $validated = $validator->validated();
            $validated['admin_id'] = $data['admin_id'];

            $listing = $this->listingService->createListing($validated);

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

        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'description' => 'sometimes|nullable|string',
            'price' => 'sometimes|required|numeric',
            'area' => 'sometimes|required|numeric',
            'city' => 'sometimes|required|string',
            'country' => 'sometimes|nullable|string',
            'district' => 'sometimes|nullable|string',
            'full_address' => 'sometimes|nullable|string',
            'type' => 'sometimes|required|string',
            'status' => 'sometimes|required|string',
            'rooms' => 'sometimes|integer',
            'bedrooms' => 'sometimes|integer',
            'bathrooms' => 'sometimes|integer',
            'floors' => 'sometimes|integer',
            'year_built' => 'sometimes|nullable|integer',
            'facing' => 'sometimes|nullable|string',
            'area_number' => 'sometimes|nullable|string',
            'owner_name' => 'sometimes|required|string',
            'owner_phone' => 'sometimes|required|string',
            'lat' => 'sometimes|nullable|numeric',
            'lng' => 'sometimes|nullable|numeric',
            'images' => 'sometimes|nullable|array',
            'listing_status' => 'sometimes|string',
        ]);

        $listing->update($validated);

        return response()->json($listing);
    }

    public function destroy($id)
    {
        $listing = Listing::findOrFail($id);
        $listing->delete();

        return response()->json(['message' => 'Listing deleted successfully']);
    }
}

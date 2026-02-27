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
        $this->middleware('auth:sanctum');
        $this->listingService = $listingService;
    }

    public function index(Request $request)
    {
        if ($request->has(['min_price', 'max_price']) || $request->has('type')) {
            return $this->listingService->searchListings($request->all());
        }
        return Listing::with('admin')->get();
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric',
            'area' => 'required|numeric',
            'city' => 'required|string',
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

        $validated['admin_id'] = Auth::id() ?? 1;

        $listing = $this->listingService->createListing($validated);

        return response()->json($listing, 201);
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

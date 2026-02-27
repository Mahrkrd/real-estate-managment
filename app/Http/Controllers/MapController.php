<?php

namespace App\Http\Controllers;

use App\Models\Listing;
use Illuminate\Http\Request;

class MapController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:sanctum');
    }

    public function index()
    {
        // Return listings with location data for the map
        return Listing::select('id', 'title', 'price', 'type', 'status', 'lat', 'lng', 'listing_status')
            ->whereNotNull('lat')
            ->whereNotNull('lng')
            ->where('listing_status', 'available')
            ->get();
    }
}

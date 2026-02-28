<?php

namespace App\Http\Controllers;

use App\Models\Listing;
use Illuminate\Http\Request;

class MapController extends Controller
{

    public function index()
    {
        // Return all listings with location data for the map
        return Listing::with('admin')
            ->whereNotNull('lat')
            ->whereNotNull('lng')
            ->where(function ($query) {
                $query->where('listing_status', 'available')
                      ->orWhereNull('listing_status');
            })
            ->latest()
            ->get();
    }
}

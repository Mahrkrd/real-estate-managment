<?php

namespace App\Services;

use App\Models\Listing;
use Illuminate\Support\Facades\DB;

class ListingService
{
    /**
     * Create a new listing with additional processing if needed.
     */
    public function createListing(array $data)
    {
        return DB::transaction(function () use ($data) {
            // Business logic: e.g., calculating additional metrics or notifying admins
            $listing = Listing::create($data);
            
            return $listing;
        });
    }

    /**
     * Archive a listing instead of deleting it.
     */
    public function archiveListing($id)
    {
        $listing = Listing::findOrFail($id);
        $listing->update(['listing_status' => 'archived']);
        
        return $listing;
    }

    /**
     * Search listings with complex filters.
     */
    public function searchListings(array $filters)
    {
        $query = Listing::query();

        if (isset($filters['min_price'])) {
            $query->where('price', '>=', $filters['min_price']);
        }

        if (isset($filters['max_price'])) {
            $query->where('price', '<=', $filters['max_price']);
        }

        if (isset($filters['type'])) {
            $query->where('type', $filters['type']);
        }

        return $query->latest()->get();
    }
}

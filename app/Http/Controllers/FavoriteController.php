<?php

namespace App\Http\Controllers;

use App\Models\Favorite;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    /**
     * Get all favorite listing IDs for the authenticated admin.
     */
    public function index(Request $request)
    {
        $ids = Favorite::where('admin_id', $request->user()->id)
            ->pluck('listing_id');

        return response()->json($ids);
    }

    /**
     * Toggle a listing as favorite (add if not exists, remove if exists).
     */
    public function toggle(Request $request, $listingId)
    {
        $adminId = $request->user()->id;

        $existing = Favorite::where('admin_id', $adminId)
            ->where('listing_id', $listingId)
            ->first();

        if ($existing) {
            $existing->delete();
            return response()->json(['status' => 'removed']);
        }

        Favorite::create([
            'admin_id' => $adminId,
            'listing_id' => (int) $listingId,
        ]);

        return response()->json(['status' => 'added']);
    }
}

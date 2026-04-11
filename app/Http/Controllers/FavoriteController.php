<?php

namespace App\Http\Controllers;

use App\Models\Favorite;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    /**
     * Get favorite listing IDs.
     * - Regular admin: returns their own favorite IDs as a flat array.
     * - Super admin: returns all favorites grouped by admin_id: { admin_id: [listing_id, ...], ... }
     */
    public function index(Request $request)
    {
        $user = $request->user();

        if ($user->role === 'super_admin') {
            $rows = Favorite::all(['admin_id', 'listing_id']);
            $grouped = [];
            foreach ($rows as $row) {
                $grouped[$row->admin_id][] = $row->listing_id;
            }
            return response()->json(['super_admin' => true, 'grouped' => $grouped]);
        }

        $ids = Favorite::where('admin_id', $user->id)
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

<?php

namespace App\Http\Controllers;

use App\Models\ListingType;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ListingTypeController extends Controller
{
    /**
     * GET /listing-types
     * Returns all active types (all authenticated users).
     * Super admin gets all types including inactive ones.
     */
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = ListingType::orderBy('sort_order')->orderBy('name');

        if (!$user || $user->role !== 'super_admin') {
            $query->where('is_active', true);
        }

        return response()->json($query->get());
    }

    /**
     * POST /listing-types  (super_admin only)
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'name'              => 'required|string|max:100|unique:listing_types,name',
            'category'          => 'required|in:residential,commercial,land',
            'icon'              => 'nullable|string|max:100',
            'allowed_fields'    => 'required|array',
            'allowed_fields.*'  => 'string',
            'sort_order'        => 'nullable|integer',
            'is_active'         => 'nullable|boolean',
            'is_subunit'        => 'nullable|boolean',
            'parent_type_slug'  => 'nullable|string|max:100',
        ]);

        $data['slug'] = Str::slug($data['name']);

        // Ensure slug uniqueness
        $base = $data['slug'];
        $n    = 1;
        while (ListingType::where('slug', $data['slug'])->exists()) {
            $data['slug'] = $base . '-' . $n++;
        }

        $type = ListingType::create($data);

        return response()->json($type, 201);
    }

    /**
     * PUT /listing-types/{id}  (super_admin only)
     */
    public function update(Request $request, $id)
    {
        $type = ListingType::findOrFail($id);

        $data = $request->validate([
            'name'              => 'sometimes|required|string|max:100|unique:listing_types,name,' . $id,
            'category'          => 'sometimes|required|in:residential,commercial,land',
            'icon'              => 'nullable|string|max:100',
            'allowed_fields'    => 'sometimes|required|array',
            'allowed_fields.*'  => 'string',
            'sort_order'        => 'nullable|integer',
            'is_active'         => 'nullable|boolean',
            'is_subunit'        => 'nullable|boolean',
            'parent_type_slug'  => 'nullable|string|max:100',
        ]);

        if (isset($data['name'])) {
            $data['slug'] = Str::slug($data['name']);
        }

        $type->update($data);

        return response()->json($type);
    }

    /**
     * DELETE /listing-types/{id}  (super_admin only)
     * Soft-deactivate: set is_active = false unless no listings use it,
     * in which case hard delete.
     */
    public function destroy(Request $request, $id)
    {
        $type = ListingType::findOrFail($id);

        if ($type->listings()->exists()) {
            // Cannot delete types that are in use — deactivate instead
            $type->update(['is_active' => false]);
            return response()->json(['message' => 'Type deactivated (in use by listings).']);
        }

        $type->delete();

        return response()->json(['message' => 'Listing type deleted.']);
    }
}

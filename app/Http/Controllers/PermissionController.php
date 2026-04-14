<?php

namespace App\Http\Controllers;

use App\Models\Permission;
use Illuminate\Http\Request;

/**
 * @deprecated DEAD CODE — This controller is NOT registered in any route.
 * The permission system was removed in favor of a role-based (admin/super_admin) model.
 * Kept temporarily for reference. Safe to delete in a future cleanup.
 */
class PermissionController extends Controller
{

    public function index()
    {
        return Permission::all();
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|unique:permissions',
            'category' => 'nullable|string',
            'description' => 'nullable|string',
        ]);

        $permission = Permission::create($validated);

        return response()->json($permission, 201);
    }

    public function show($id)
    {
        $permission = Permission::findOrFail($id);
        return response()->json($permission);
    }

    public function update(Request $request, $id)
    {
        $permission = Permission::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'slug' => 'sometimes|required|string|unique:permissions,slug,' . $permission->id,
            'category' => 'sometimes|nullable|string',
            'description' => 'sometimes|nullable|string',
        ]);

        $permission->update($validated);

        return response()->json($permission);
    }

    public function destroy($id)
    {
        $permission = Permission::findOrFail($id);
        $permission->delete();

        return response()->json(['message' => 'Permission deleted successfully']);
    }
}

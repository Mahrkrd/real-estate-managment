<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AdminController extends Controller
{

    public function index(Request $request)
    {
        \Illuminate\Support\Facades\DB::statement('SET SESSION sort_buffer_size = 67108864');
        $query = Admin::orderByDesc('id');

        if ($request->filled('search')) {
            $q = $request->search;
            $query->where(function ($sub) use ($q) {
                $sub->where('name',  'like', "%{$q}%")
                    ->orWhere('email', 'like', "%{$q}%");
            });
        }

        $perPage = min((int) $request->get('per_page', 100), 500);
        $page    = max(1, (int) $request->get('page', 1));
        $total   = $query->count();
        $items   = (clone $query)->skip(($page - 1) * $perPage)->take($perPage)->get();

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
        // Permission check: only super_admins can create new admins (fallback for middleware)
        if ($request->user() && $request->user()->role !== 'super_admin') {
            return response()->json(['message' => 'Unauthorized. Only super_admin can create admins.'], 403);
        }

        // Merge defaults if they are missing in the request payload
        if (!$request->has('admin_number')) {
            $nextId = (\App\Models\Admin::max('id') ?? 0) + 1;
            $request->merge(['admin_number' => 'ژ. ' . date('Y') . '-' . str_pad($nextId, 3, '0', STR_PAD_LEFT)]);
        }
        if (!$request->has('role')) {
            $request->merge(['role' => 'admin']);
        }
        if (!$request->has('status')) {
            $request->merge(['status' => 'active']);
        }

        $validated = $request->validate([
            'admin_number' => 'required|unique:admins,admin_number',
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:admins,email',
            'password' => 'required|string|min:8',
            'role' => ['required', Rule::in(['admin', 'super_admin'])],
            'status' => ['required', Rule::in(['active', 'inactive', 'suspended'])],
            'system_language' => 'nullable|string|max:10',
            'contract_language' => 'nullable|string|max:10',
            'permissions' => 'nullable|array',
        ]);

        $data = $request->all();
        $data['password'] = Hash::make($data['password']);

        $admin = Admin::create($data);

        return response()->json($admin, 201);
    }

    public function show($id)
    {
        $admin = Admin::findOrFail($id);
        return response()->json($admin);
    }

    public function update(Request $request, $id)
    {
        $admin = Admin::findOrFail($id);

        $validated = $request->validate([
            'admin_number' => ['sometimes', 'required', Rule::unique('admins')->ignore($admin->id)],
            'name' => 'sometimes|required|string|max:255',
            'email' => ['sometimes', 'required', 'email', Rule::unique('admins')->ignore($admin->id)],
            'password' => 'sometimes|nullable|string|min:8',
            'role' => ['sometimes', 'required', Rule::in(['admin', 'super_admin'])],
            'status' => ['sometimes', 'required', Rule::in(['active', 'inactive', 'suspended'])],
            'system_language' => 'sometimes|string|max:10',
            'contract_language' => 'sometimes|string|max:10',
            'permissions' => 'nullable|array',
        ]);

        if (isset($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        }

        $admin->update($validated);

        return response()->json($admin);
    }

    public function destroy($id)
    {
        $admin = Admin::findOrFail($id);
        $admin->delete();

        return response()->json(['message' => 'Admin deleted successfully']);
    }

    public function updatePermissions(Request $request, $id)
    {
        $admin = Admin::findOrFail($id);
        
        $validated = $request->validate([
            'permissions' => 'required|array',
        ]);

        $admin->update([
            'permissions' => $validated['permissions']
        ]);

        return response()->json(['message' => 'Permissions updated successfully', 'admin' => $admin]);
    }
}

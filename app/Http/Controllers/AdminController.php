<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AdminController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:sanctum');
    }

    public function index()
    {
        return Admin::all();
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'admin_number' => 'required|unique:admins',
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:admins',
            'password' => 'required|string|min:8',
            'role' => ['required', Rule::in(['admin', 'super_admin'])],
            'status' => ['required', Rule::in(['active', 'inactive', 'suspended'])],
            'system_language' => 'string|max:10',
            'contract_language' => 'string|max:10',
            'permissions' => 'nullable|array',
        ]);

        $validated['password'] = Hash::make($validated['password']);

        $admin = Admin::create($validated);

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

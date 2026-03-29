<?php

namespace App\Http\Controllers;

use App\Models\Owner;
use Illuminate\Http\Request;

class OwnerController extends Controller
{
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = Owner::orderByDesc('id');

        // Regular admins only see their own owners
        if ($user->role !== 'super_admin') {
            $query->where('admin_id', $user->id);
        }

        if ($request->filled('search')) {
            $q = $request->search;
            $query->where(function ($sub) use ($q) {
                $sub->where('name',  'like', "%{$q}%")
                    ->orWhere('phone', 'like', "%{$q}%");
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
        $data = $request->validate([
            'name'    => 'required|string|max:255',
            'phone'   => 'nullable|string|max:50',
            'email'   => 'nullable|email|max:255',
            'address' => 'nullable|string',
            'notes'   => 'nullable|string',
        ]);

        $data['admin_id'] = $request->user()->id;

        $owner = Owner::create($data);

        return response()->json($owner, 201);
    }

    public function show($id)
    {
        $user  = request()->user();
        $owner = Owner::with(['listings', 'contracts.listing'])->findOrFail($id);

        if ($user->role !== 'super_admin' && $owner->admin_id !== $user->id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        return response()->json($owner);
    }

    public function update(Request $request, $id)
    {
        $user  = $request->user();
        $owner = Owner::findOrFail($id);

        if ($user->role !== 'super_admin' && $owner->admin_id !== $user->id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $data = $request->validate([
            'name'    => 'sometimes|required|string|max:255',
            'phone'   => 'nullable|string|max:50',
            'email'   => 'nullable|email|max:255',
            'address' => 'nullable|string',
            'notes'   => 'nullable|string',
        ]);

        $owner->update($data);

        return response()->json($owner);
    }

    public function destroy($id)
    {
        $user  = request()->user();
        $owner = Owner::findOrFail($id);

        if ($user->role !== 'super_admin' && $owner->admin_id !== $user->id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $owner->delete();

        return response()->json(['message' => 'Owner deleted']);
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Carbon\Carbon;

class AdminController extends Controller
{

    public function index(Request $request)
    {
        if (\Illuminate\Support\Facades\DB::getDriverName() === 'mysql') {
            \Illuminate\Support\Facades\DB::statement('SET SESSION sort_buffer_size = 67108864');
        }

        $query = Admin::withCount([
            'listings as real_listings_count' => function ($q) {
                $q->realListings();
            },
            'listings as active_real_listings_count' => function ($q) {
                $q->realListings()->available();
            },
            'listings as archived_real_listings_count' => function ($q) {
                $q->realListings()->archived();
            },
        ])->orderByDesc('id');

        if ($request->filled('search')) {
            $q = $request->search;
            $query->where(function ($sub) use ($q) {
                $sub->where('name',  'like', "%{$q}%")
                    ->orWhere('email', 'like', "%{$q}%");
            });
        }

        $requestPerPage = (int) $request->get('per_page', -1);
        $total   = $query->count();

        if ($requestPerPage === -1) {
            $items = $query->get();
            $perPage = $total;
            $page = 1;
        } else {
            $perPage = $requestPerPage;
            $page    = max(1, (int) $request->get('page', 1));
            $items   = (clone $query)->skip(($page - 1) * $perPage)->take($perPage)->get();
        }

        // Append computed fields
        $items->each(function ($admin) {
            $admin->is_expired = $admin->isPlanExpired();
            $admin->days_remaining = $admin->daysRemaining();
        });

        \Illuminate\Support\Facades\Log::debug('Admin list fetched', ['count' => $items->count(), 'total' => $total]);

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
            'account_plan' => ['sometimes', Rule::in(['trial', 'yearly'])],
            'languages' => 'nullable|array',
            'languages.*' => 'string|max:10',
            'contract_languages' => 'nullable|array',
            'contract_languages.*' => 'string|max:10',
            'default_language' => 'nullable|string|max:10',
            'default_contract_language' => 'nullable|string|max:10',
            'office_name' => 'nullable|string|max:255',
            'phone_1' => 'nullable|string|max:20',
            'phone_2' => 'nullable|string|max:20',
            'manager_name' => 'nullable|string|max:255',
            'address' => 'nullable|string|max:500',
            'office_logo' => 'nullable|string',
        ]);

        $data = $request->all();
        $data['password'] = Hash::make($data['password']);

        // Set plan dates based on account_plan
        $plan = $data['account_plan'] ?? 'yearly';
        $data['account_plan'] = $plan;
        $data['plan_started_at'] = now();
        $data['is_suspended'] = false;

        if ($plan === 'trial') {
            $data['plan_expires_at'] = now()->addDays(10);
        } else {
            // yearly
            $data['plan_expires_at'] = now()->addYear();
        }

        $admin = Admin::create($data);

        // Append computed fields
        $admin->is_expired = $admin->isPlanExpired();
        $admin->days_remaining = $admin->daysRemaining();

        return response()->json($admin, 201);
    }

    public function show($id)
    {
        $admin = Admin::findOrFail($id);
        $admin->is_expired = $admin->isPlanExpired();
        $admin->days_remaining = $admin->daysRemaining();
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
            'account_plan' => ['sometimes', Rule::in(['trial', 'yearly'])],
            'languages' => 'nullable|array',
            'languages.*' => 'string|max:10',
            'contract_languages' => 'nullable|array',
            'contract_languages.*' => 'string|max:10',
            'default_language' => 'nullable|string|max:10',
            'default_contract_language' => 'nullable|string|max:10',
            'office_name' => 'nullable|string|max:255',
            'phone_1' => 'nullable|string|max:20',
            'phone_2' => 'nullable|string|max:20',
            'manager_name' => 'nullable|string|max:255',
            'address' => 'nullable|string|max:500',
            'office_logo' => 'nullable|string',
        ]);

        if (isset($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        }

        $admin->update($validated);

        $admin->is_expired = $admin->isPlanExpired();
        $admin->days_remaining = $admin->daysRemaining();

        return response()->json($admin);
    }

    public function destroy($id)
    {
        $admin = Admin::findOrFail($id);
        $admin->delete();

        return response()->json(['message' => 'Admin deleted successfully']);
    }

    /**
     * Suspend an admin account (e.g. non-payment).
     * Data is preserved, admin just can't log in.
     */
    public function suspend($id)
    {
        $admin = Admin::findOrFail($id);
        if ($admin->role === 'super_admin') {
            return response()->json(['message' => 'Cannot suspend a super admin.'], 403);
        }

        $admin->update([
            'is_suspended' => true,
            'status' => 'suspended',
        ]);

        $admin->is_expired = $admin->isPlanExpired();
        $admin->days_remaining = $admin->daysRemaining();

        return response()->json(['message' => 'Admin suspended successfully.', 'admin' => $admin]);
    }

    /**
     * Reactivate a suspended admin account.
     */
    public function activate($id)
    {
        $admin = Admin::findOrFail($id);

        $admin->update([
            'is_suspended' => false,
            'status' => 'active',
        ]);

        $admin->is_expired = $admin->isPlanExpired();
        $admin->days_remaining = $admin->daysRemaining();

        return response()->json(['message' => 'Admin activated successfully.', 'admin' => $admin]);
    }

    /**
     * Upgrade an admin account plan.
     * trial -> yearly  OR  renew yearly for another year.
     * Preserves all existing data.
     */
    public function upgrade(Request $request, $id)
    {
        $admin = Admin::findOrFail($id);

        $request->validate([
            'plan' => ['required', Rule::in(['yearly'])],
        ]);

        $admin->update([
            'account_plan' => 'yearly',
            'plan_started_at' => now(),
            'plan_expires_at' => now()->addYear(),
            'is_suspended' => false,
            'status' => 'active',
        ]);

        $admin->is_expired = $admin->isPlanExpired();
        $admin->days_remaining = $admin->daysRemaining();

        return response()->json(['message' => 'Admin upgraded to yearly plan successfully.', 'admin' => $admin]);
    }
}

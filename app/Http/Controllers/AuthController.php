<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $admin = Admin::where('email', $request->email)->first();

        if (!$admin || !Hash::check($request->password, $admin->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if ($admin->status !== 'active') {
             throw ValidationException::withMessages([
                'email' => ['Your account is inactive. Please contact the super admin.'],
            ]);
        }

        // Check if account is suspended by super admin
        if ($admin->is_suspended) {
            throw ValidationException::withMessages([
                'email' => ['Your account has been suspended. Please contact the super admin to reactivate.'],
            ]);
        }

        // Check if plan has expired (for non super_admin accounts)
        if ($admin->role !== 'super_admin' && $admin->isPlanExpired()) {
            // Auto-set status to inactive
            $admin->update(['status' => 'inactive']);
            throw ValidationException::withMessages([
                'email' => ['Your account plan has expired. Please contact the super admin to renew.'],
            ]);
        }

        $token = $admin->createToken('auth_token')->plainTextToken;

        // Also establish a session for SPA (cookie-based) auth as a fallback
        Auth::guard('web')->login($admin);

        // Ensure delete_contracts permission is correctly set
        // Super admins: false (they manage, not delete)
        // Regular admins: true (they can delete their last mistake)
        $perms = $admin->permissions ?? [];
        if (!is_array($perms)) {
            $perms = json_decode(json_encode($perms), true) ?? [];
        }
        if (!isset($perms['actions'])) {
            $perms['actions'] = [];
        }
        $perms['actions']['delete_contracts'] = ($admin->role !== 'super_admin');
        $admin->permissions = $perms;
        $admin->save();

        // Append computed fields
        $admin->is_expired = $admin->isPlanExpired();
        $admin->days_remaining = $admin->daysRemaining();

        return response()->json([
            'user' => $admin,
            'token' => $token,
            'token_type' => 'Bearer'
        ]);
    }

    public function logout(Request $request)
    {
        // Delete the current access token
        $user = $request->user();
        if ($user) {
            // Delete current token using Sanctum's method
            $user->tokens()->where('id', $user->currentAccessToken()->id)->delete();
        }

        // Also destroy the web session
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Successfully logged out'
        ]);
    }

    public function me(Request $request)
    {
        $user = $request->user();
        $user->is_expired = $user->isPlanExpired();
        $user->days_remaining = $user->daysRemaining();
        return response()->json($user);
    }

    public function updateSettings(Request $request)
    {
        $user = $request->user();
        $validated = $request->validate([
            'office_name' => 'nullable|string|max:255',
            'phone_1' => 'nullable|string|max:255',
            'phone_2' => 'nullable|string|max:255',
            'manager_name' => 'nullable|string|max:255',
            'address' => 'nullable|string|max:255',
            'office_logo' => 'nullable|string', // URL from upload controller
        ]);

        $user->update($validated);

        $user->is_expired = $user->isPlanExpired();
        $user->days_remaining = $user->daysRemaining();

        return response()->json([
            'message' => 'Settings updated successfully',
            'user' => $user
        ]);
    }
}

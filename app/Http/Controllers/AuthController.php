<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

/**
 * AuthController uses ActivityLogger directly via constructor DI (not a ManagerService).
 *
 * Rationale: Auth events (login, logout, loginFailed) are cross-cutting concerns
 * with no entity-specific business logic or side effects. Creating an AuthManagerService
 * would add indirection without value. This matches the BuildingController pattern.
 */
class AuthController extends Controller
{
    protected ActivityLogger $logger;

    public function __construct(ActivityLogger $logger)
    {
        $this->logger = $logger;
    }

    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $admin = Admin::where('email', $request->email)->first();

        if (!$admin || !Hash::check($request->password, $admin->password)) {
            // Log failed login attempt (non-blocking)
            try {
                $this->logger->loginFailed(
                    $request->email,
                    ['ip' => $request->ip()]
                );
            } catch (\Throwable $logError) {
                // Non-blocking
            }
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

        // Append computed fields
        $admin->is_expired = $admin->isPlanExpired();
        $admin->days_remaining = $admin->daysRemaining();

        // Log successful login (non-blocking)
        try {
            $this->logger->loginSucceeded(
                $admin->id,
                $admin->email,
                ['ip' => $request->ip()]
            );
        } catch (\Throwable $logError) {
            // Non-blocking
        }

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
            // Activity logging (non-blocking)
            try {
                $this->logger->loggedOut($user->id);
            } catch (\Throwable $logError) {
                // Non-blocking
            }

            // Delete current token using Sanctum's method
            $user->tokens()->where('id', $user->currentAccessToken()->id)->delete();
        }

        // Only try to invalidate session if it exists (for web routes, not API)
        try {
            if (method_exists($request, 'session') && $request->hasCookie(config('session.cookie'))) {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }
        } catch (\Exception $e) {
            // Silently fail for API-only requests without sessions
            // Sanctum token deletion above is the important part for API
        }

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
            'name'         => 'nullable|string|max:255',
            'office_name'  => 'nullable|string|max:255',
            'phone_1'      => 'nullable|string|max:255',
            'phone_2'      => 'nullable|string|max:255',
            'manager_name' => 'nullable|string|max:255',
            'address'      => 'nullable|string|max:255',
            'office_logo'  => 'nullable|string', // URL from upload controller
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

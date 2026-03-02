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

        $token = $admin->createToken('auth_token')->plainTextToken;

        // Also establish a session for SPA (cookie-based) auth as a fallback
        Auth::guard('web')->login($admin);

        return response()->json([
            'user' => $admin,
            'token' => $token,
            'token_type' => 'Bearer'
        ]);
    }

    public function logout(Request $request)
    {
        // Delete the personal access token
        if ($request->user()->currentAccessToken() &&
            !($request->user()->currentAccessToken() instanceof \Laravel\Sanctum\TransientToken)) {
            $request->user()->currentAccessToken()->delete();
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
        return response()->json($request->user());
    }
}

<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class PermissionMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, string $category, string $permission): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        // Super Admin has full access to everything
        if ($user->role === 'super_admin') {
            return $next($request);
        }

        $permissions = $user->permissions ?? [];

        // If the admin is set to view_only, block ALL write/mutating actions regardless of other permissions
        if (!empty($permissions['actions']['view_only'])) {
            return response()->json([
                'message' => 'Access denied. Your account is in view-only mode.'
            ], 403);
        }

        // Check the specific granular permission
        if (isset($permissions[$category][$permission]) && $permissions[$category][$permission] === true) {
            return $next($request);
        }

        return response()->json(['message' => 'You do not have permission to perform this action.'], 403);
    }
}

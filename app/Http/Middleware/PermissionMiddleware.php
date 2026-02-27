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

        // Super Admin has full access
        if ($user->role === 'super_admin') {
            return $next($request);
        }

        // Check granular permission
        $permissions = $user->permissions;
        if (isset($permissions[$category][$permission]) && $permissions[$category][$permission] === true) {
            return $next($request);
        }

        return response()->json(['message' => 'You do not have permission to access this section.'], 403);
    }
}

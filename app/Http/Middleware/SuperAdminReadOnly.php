<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Block any write operations (POST, PUT, PATCH, DELETE) for super_admin.
 * Super admin is a read-only monitoring account — they can VIEW all data
 * but must never create, update, or delete any records.
 */
class SuperAdminReadOnly
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && $user->role === 'super_admin' && !$request->isMethod('GET')) {
            return response()->json([
                'message' => 'Super admin is read-only. Write operations are not permitted.',
            ], 403);
        }

        return $next($request);
    }
}

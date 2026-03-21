<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * @deprecated Permission middleware removed — admin access is now language-only.
 * Kept as a no-op to avoid errors if referenced anywhere.
 */
class PermissionMiddleware
{
    public function handle(Request $request, Closure $next, string $category = '', string $permission = ''): Response
    {
        return $next($request);
    }
}

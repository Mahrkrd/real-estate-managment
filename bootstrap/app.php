<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\Routing\Exception\RouteNotFoundException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();
        $middleware->validateCsrfTokens(except: ['api/*']);
        $middleware->alias([
            'role'               => \App\Http\Middleware\RoleMiddleware::class,
            'super_admin_readonly' => \App\Http\Middleware\SuperAdminReadOnly::class,
        ]);
        // API requests: throw AuthenticationException (401 JSON) instead of
        // redirecting to a non-existent "login" route (which causes a 500).
        $middleware->redirectGuestsTo(function (Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                throw new AuthenticationException('Unauthenticated.');
            }
            return '/login';
        });
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Force ALL API errors to return JSON — never plain text or HTML
        $exceptions->render(function (\Throwable $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                if ($e instanceof ValidationException) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Validation failed',
                        'errors'  => $e->errors(),
                    ], 422);
                }

                // Catch all authentication/authorization exceptions
                if ($e instanceof AuthenticationException
                    || $e instanceof \Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException
                    || str_contains(strtolower($e->getMessage()), 'unauthenticated')
                ) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Unauthenticated',
                    ], 401);
                }

                // Model not found → 404 (not 500!)
                if ($e instanceof ModelNotFoundException) {
                    $model = class_basename($e->getModel());
                    return response()->json([
                        'success' => false,
                        'message' => "{$model} not found",
                    ], 404);
                }

                // Route not found → 404
                if ($e instanceof RouteNotFoundException
                    || $e instanceof \Symfony\Component\HttpKernel\Exception\NotFoundHttpException
                ) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Endpoint not found',
                    ], 404);
                }

                // Access denied → 403
                if ($e instanceof \Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException
                    || $e instanceof \Illuminate\Auth\Access\AuthorizationException
                ) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Unauthorized action',
                    ], 403);
                }

                $status = $e instanceof HttpException ? $e->getStatusCode() : 500;

                if ($status === 500) {
                    Log::error('Unhandled API Exception: ' . $e->getMessage(), [
                        'exception' => get_class($e),
                        'file'      => $e->getFile(),
                        'line'      => $e->getLine(),
                        'url'       => $request->fullUrl(),
                        'method'    => $request->method(),
                        'trace'     => $e->getTraceAsString(),
                    ]);
                }

                return response()->json([
                    'success' => false,
                    'message' => $status === 500
                        ? 'Internal server error'
                        : ($e->getMessage() ?: 'Request failed'),
                ], $status);
            }
        });
    })->create();

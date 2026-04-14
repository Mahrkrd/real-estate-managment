<?php

/**
 * API v1 Route File — Versioning Preparation
 *
 * This file is prepared for future API versioning. When ready to introduce breaking
 * changes, the workflow is:
 *
 * 1. Copy current api.php routes into this file under the /v1 prefix
 * 2. Create routes/api_v2.php for the new version
 * 3. Register both in bootstrap/app.php:
 *      ->withRouting(
 *          api: __DIR__.'/../routes/api.php',          // current (unversioned)
 *          // apiPrefix: 'api',
 *      )
 *    Then in AppServiceProvider or a RouteServiceProvider:
 *      Route::prefix('api/v1')->group(base_path('routes/api_v1.php'));
 *      Route::prefix('api/v2')->group(base_path('routes/api_v2.php'));
 *
 * 4. The current routes/api.php continues to serve as the "latest" unversioned API
 *    while v1 is frozen for backward compatibility.
 *
 * CURRENT STATUS: Placeholder only. No routes registered here yet.
 * The active API is served from routes/api.php without a version prefix.
 */

// Future: versioned routes will be registered here

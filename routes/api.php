<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\ListingController;
use App\Http\Controllers\ListingTypeController;
use App\Http\Controllers\ContractController;
use App\Http\Controllers\LandContractController;
use App\Http\Controllers\FinanceContractController;
use App\Http\Controllers\LanguageController;
use App\Http\Controllers\MapController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\UploadController;
use App\Http\Controllers\BuildingController;
use App\Http\Controllers\FavoriteController;
use App\Http\Controllers\OwnerController;
use App\Http\Controllers\ProjectController;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');

// Health check — no auth required, helps diagnose DB/migration issues
Route::get('/health', function () {
    $checks = [];
    $ok = true;

    try {
        \Illuminate\Support\Facades\DB::select('SELECT 1');
        $checks['database'] = 'connected';
    } catch (\Throwable $e) {
        $checks['database'] = 'ERROR: ' . $e->getMessage();
        $ok = false;
    }

    $tables = ['admins', 'listings', 'contracts', 'owners', 'listing_types', 'projects', 'buildings'];
    foreach ($tables as $table) {
        $checks['tables'][$table] = \Illuminate\Support\Facades\Schema::hasTable($table) ? 'exists' : 'MISSING';
        if ($checks['tables'][$table] === 'MISSING') $ok = false;
    }

    $columns = [
        'contracts' => ['owner_id', 'buyer_owner_id', 'is_hidden'],
        'listings'  => ['owner_id', 'listing_type_id', 'project_id'],
        'owners'    => ['phone2', 'default_phone'],
    ];
    foreach ($columns as $table => $cols) {
        foreach ($cols as $col) {
            $exists = \Illuminate\Support\Facades\Schema::hasTable($table)
                && \Illuminate\Support\Facades\Schema::hasColumn($table, $col);
            $checks['columns'][$table . '.' . $col] = $exists ? 'exists' : 'MISSING';
            if (!$exists) $ok = false;
        }
    }

    return response()->json([
        'status' => $ok ? 'healthy' : 'needs_migration',
        'message' => $ok ? 'All systems operational' : 'Run: php artisan migrate',
        'checks' => $checks,
    ], $ok ? 200 : 503);
});

Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/me/settings', [AuthController::class, 'updateSettings']);
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    Route::apiResource('admins', AdminController::class)->middleware('role:super_admin');
    Route::post('admins/{id}/suspend', [AdminController::class, 'suspend'])->middleware('role:super_admin');
    Route::post('admins/{id}/activate', [AdminController::class, 'activate'])->middleware('role:super_admin');
    Route::post('admins/{id}/upgrade', [AdminController::class, 'upgrade'])->middleware('role:super_admin');
    
    // Owners
    Route::get('owners/filter-options', [OwnerController::class, 'filterOptions']);
    Route::get('owners', [OwnerController::class, 'index']);
    Route::get('owners/{id}', [OwnerController::class, 'show']);
    Route::post('owners', [OwnerController::class, 'store'])->middleware('super_admin_readonly');
    Route::put('owners/{id}', [OwnerController::class, 'update'])->middleware('super_admin_readonly');
    Route::delete('owners/{id}', [OwnerController::class, 'destroy'])->middleware('super_admin_readonly');
    Route::post('owners/{id}/link-project', [OwnerController::class, 'linkToProject'])->middleware('super_admin_readonly');
    Route::delete('owners/{id}/unlink-project/{projectId}', [OwnerController::class, 'unlinkFromProject'])->middleware('super_admin_readonly');

    // Listing Types — read for all, write for super_admin only
    Route::get('listing-types', [ListingTypeController::class, 'index']);
    Route::post('listing-types', [ListingTypeController::class, 'store'])->middleware('role:super_admin');
    Route::put('listing-types/{id}', [ListingTypeController::class, 'update'])->middleware('role:super_admin');
    Route::delete('listing-types/{id}', [ListingTypeController::class, 'destroy'])->middleware('role:super_admin');

    // Listings — read always allowed; write actions gated by permission
    Route::get('listings', [ListingController::class, 'index']);
    Route::get('listings/{id}', [ListingController::class, 'show']);
    Route::post('listings', [ListingController::class, 'store'])->middleware('super_admin_readonly');
    Route::put('listings/{id}', [ListingController::class, 'update'])->middleware('super_admin_readonly');
    Route::delete('listings/{id}', [ListingController::class, 'destroy'])->middleware('super_admin_readonly');
    Route::get('listings/{id}/apartments', [ListingController::class, 'getApartments']);
    Route::post('listings/{id}/apartments', [ListingController::class, 'addApartment'])->middleware('super_admin_readonly');
    Route::delete('listings/{id}/apartments/{aptId}', [ListingController::class, 'removeApartment'])->middleware('super_admin_readonly');

    // Buildings — read always allowed; write actions gated by listing permissions
    Route::get('buildings', [BuildingController::class, 'index']);
    Route::get('buildings/{id}', [BuildingController::class, 'show']);
    Route::post('buildings', [BuildingController::class, 'store'])->middleware('super_admin_readonly');
    Route::put('buildings/{id}', [BuildingController::class, 'update'])->middleware('super_admin_readonly');
    Route::delete('buildings/{id}', [BuildingController::class, 'destroy'])->middleware('super_admin_readonly');
    Route::post('buildings/{id}/listings', [BuildingController::class, 'addListing'])->middleware('super_admin_readonly');

    // Contracts — granular permission gates on all write actions
    Route::get('contracts/summary', [ContractController::class, 'summary']);
    Route::get('contracts/next-number', [ContractController::class, 'nextNumber']);
    Route::get('contracts', [ContractController::class, 'index']);
    Route::get('contracts/{id}', [ContractController::class, 'show']);
    Route::post('contracts', [ContractController::class, 'store'])->middleware('super_admin_readonly');
    Route::put('contracts/{id}', [ContractController::class, 'update'])->middleware('super_admin_readonly');
    Route::post('contracts/{id}/hide', [ContractController::class, 'hide'])->middleware('super_admin_readonly');
    Route::delete('contracts/{id}', [ContractController::class, 'destroy'])->middleware('super_admin_readonly');

    // Land Contracts — read allowed; write actions tied to contract permissions
    Route::get('land-contracts', [LandContractController::class, 'index']);
    Route::get('land-contracts/{id}', [LandContractController::class, 'show']);
    Route::post('land-contracts', [LandContractController::class, 'store'])->middleware('super_admin_readonly');
    Route::put('land-contracts/{id}', [LandContractController::class, 'update'])->middleware('super_admin_readonly');
    Route::delete('land-contracts/{id}', [LandContractController::class, 'destroy'])->middleware('super_admin_readonly');

    // Finance Contracts — read allowed; write actions tied to contract permissions
    Route::get('finance-contracts', [FinanceContractController::class, 'index']);
    Route::get('finance-contracts/{id}', [FinanceContractController::class, 'show']);
    Route::post('finance-contracts', [FinanceContractController::class, 'store'])->middleware('super_admin_readonly');
    Route::put('finance-contracts/{id}', [FinanceContractController::class, 'update'])->middleware('super_admin_readonly');
    Route::delete('finance-contracts/{id}', [FinanceContractController::class, 'destroy'])->middleware('super_admin_readonly');

    Route::apiResource('languages', LanguageController::class);

    // Residential Projects
    Route::get('projects', [ProjectController::class, 'index']);
    Route::post('projects', [ProjectController::class, 'store'])->middleware('super_admin_readonly');
    Route::get('projects/{id}', [ProjectController::class, 'show']);
    Route::put('projects/{id}', [ProjectController::class, 'update'])->middleware('super_admin_readonly');
    Route::delete('projects/{id}', [ProjectController::class, 'destroy'])->middleware('super_admin_readonly');
    Route::post('projects/{id}/listings/{listingId}', [ProjectController::class, 'assignListing'])->middleware('super_admin_readonly');
    Route::delete('projects/{id}/listings/{listingId}', [ProjectController::class, 'removeListing'])->middleware('super_admin_readonly');
    Route::post('projects/{id}/owners/{ownerId}', [ProjectController::class, 'attachOwner'])->middleware('super_admin_readonly');
    Route::delete('projects/{id}/owners/{ownerId}', [ProjectController::class, 'detachOwner'])->middleware('super_admin_readonly');
    // Project buildings
    Route::get('projects/{id}/buildings', [ProjectController::class, 'listBuildings']);
    Route::post('projects/{id}/buildings', [ProjectController::class, 'storeBuilding'])->middleware('super_admin_readonly');

    Route::get('map/listings', [MapController::class, 'index']);

    // Image upload (multipart/form-data — avoids JSON body size limits)
    Route::post('upload', [UploadController::class, 'store'])->middleware('super_admin_readonly');
    Route::delete('upload', [UploadController::class, 'destroy'])->middleware('super_admin_readonly');

    // Favorites
    Route::get('favorites', [FavoriteController::class, 'index']);
    Route::post('favorites/{listingId}', [FavoriteController::class, 'toggle']);
});

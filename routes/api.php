<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\ClientController;
use App\Http\Controllers\ListingController;
use App\Http\Controllers\ContractController;
use App\Http\Controllers\LandContractController;
use App\Http\Controllers\FinanceContractController;
use App\Http\Controllers\LanguageController;
use App\Http\Controllers\PermissionController;
use App\Http\Controllers\MapController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\UploadController;
use App\Http\Controllers\BuildingController;
use App\Http\Controllers\FavoriteController;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/me/settings', [AuthController::class, 'updateSettings']);
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    Route::apiResource('admins', AdminController::class)->middleware('role:super_admin');
    Route::put('admins/{id}/permissions', [AdminController::class, 'updatePermissions'])->middleware('role:super_admin');
    Route::post('admins/{id}/suspend', [AdminController::class, 'suspend'])->middleware('role:super_admin');
    Route::post('admins/{id}/activate', [AdminController::class, 'activate'])->middleware('role:super_admin');
    Route::post('admins/{id}/upgrade', [AdminController::class, 'upgrade'])->middleware('role:super_admin');
    
    // Clients — view always allowed; create/update/delete blocked for view_only admins
    Route::get('clients', [ClientController::class, 'index']);
    Route::get('clients/{id}', [ClientController::class, 'show']);
    Route::post('clients', [ClientController::class, 'store'])->middleware('permission:actions,create_contracts');
    Route::put('clients/{id}', [ClientController::class, 'update'])->middleware('permission:actions,edit_contracts');
    Route::delete('clients/{id}', [ClientController::class, 'destroy'])->middleware('permission:actions,delete_contracts');

    // Listings — read always allowed; write actions gated by permission
    Route::get('listings', [ListingController::class, 'index']);
    Route::get('listings/{id}', [ListingController::class, 'show']);
    Route::post('listings', [ListingController::class, 'store'])->middleware('permission:actions,create_listings');
    Route::put('listings/{id}', [ListingController::class, 'update'])->middleware('permission:actions,edit_listings');
    Route::delete('listings/{id}', [ListingController::class, 'destroy'])->middleware('permission:actions,delete_listings');
    Route::get('listings/{id}/apartments', [ListingController::class, 'getApartments']);
    Route::post('listings/{id}/apartments', [ListingController::class, 'addApartment'])->middleware('permission:actions,create_listings');
    Route::delete('listings/{id}/apartments/{aptId}', [ListingController::class, 'removeApartment'])->middleware('permission:actions,delete_listings');

    // Buildings — read always allowed; write actions gated by listing permissions
    Route::get('buildings', [BuildingController::class, 'index']);
    Route::get('buildings/{id}', [BuildingController::class, 'show']);
    Route::post('buildings', [BuildingController::class, 'store'])->middleware('permission:actions,create_listings');
    Route::put('buildings/{id}', [BuildingController::class, 'update'])->middleware('permission:actions,edit_listings');
    Route::delete('buildings/{id}', [BuildingController::class, 'destroy'])->middleware('permission:actions,delete_listings');
    Route::post('buildings/{id}/listings', [BuildingController::class, 'addListing'])->middleware('permission:actions,create_listings');

    // Contracts — granular permission gates on all write actions
    Route::get('contracts/summary', [ContractController::class, 'summary']);
    Route::get('contracts', [ContractController::class, 'index']);
    Route::get('contracts/{id}', [ContractController::class, 'show']);
    Route::post('contracts', [ContractController::class, 'store'])->middleware('permission:actions,create_contracts');
    Route::put('contracts/{id}', [ContractController::class, 'update'])->middleware('permission:actions,edit_contracts');
    Route::post('contracts/{id}/hide', [ContractController::class, 'hide']);
    Route::delete('contracts/{id}', [ContractController::class, 'destroy'])->middleware('permission:actions,delete_contracts');

    // Land Contracts — read allowed; write actions tied to contract permissions
    Route::get('land-contracts', [LandContractController::class, 'index']);
    Route::get('land-contracts/{id}', [LandContractController::class, 'show']);
    Route::post('land-contracts', [LandContractController::class, 'store'])->middleware('permission:actions,create_contracts');
    Route::put('land-contracts/{id}', [LandContractController::class, 'update'])->middleware('permission:actions,edit_contracts');
    Route::delete('land-contracts/{id}', [LandContractController::class, 'destroy'])->middleware('permission:actions,delete_contracts');

    // Finance Contracts — read allowed; write actions tied to contract permissions
    Route::get('finance-contracts', [FinanceContractController::class, 'index']);
    Route::get('finance-contracts/{id}', [FinanceContractController::class, 'show']);
    Route::post('finance-contracts', [FinanceContractController::class, 'store'])->middleware('permission:actions,create_contracts');
    Route::put('finance-contracts/{id}', [FinanceContractController::class, 'update'])->middleware('permission:actions,edit_contracts');
    Route::delete('finance-contracts/{id}', [FinanceContractController::class, 'destroy'])->middleware('permission:actions,delete_contracts');

    Route::apiResource('languages', LanguageController::class);
    Route::apiResource('permissions', PermissionController::class)->middleware('role:super_admin');

    Route::get('map/listings', [MapController::class, 'index']);

    // Image upload (multipart/form-data — avoids JSON body size limits)
    Route::post('upload', [UploadController::class, 'store']);
    Route::delete('upload', [UploadController::class, 'destroy']);

    // Favorites
    Route::get('favorites', [FavoriteController::class, 'index']);
    Route::post('favorites/{listingId}', [FavoriteController::class, 'toggle']);
});

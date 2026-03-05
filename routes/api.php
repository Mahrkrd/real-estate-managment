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

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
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

    // Listings — read always allowed; destructive actions gated
    Route::get('listings', [ListingController::class, 'index']);
    Route::get('listings/{id}', [ListingController::class, 'show']);
    Route::post('listings', [ListingController::class, 'store']);
    Route::put('listings/{id}', [ListingController::class, 'update']);
    Route::delete('listings/{id}', [ListingController::class, 'destroy'])->middleware('permission:actions,delete_listings');
    Route::get('listings/{id}/apartments', [ListingController::class, 'getApartments']);
    Route::post('listings/{id}/apartments', [ListingController::class, 'addApartment']);
    Route::delete('listings/{id}/apartments/{aptId}', [ListingController::class, 'removeApartment'])->middleware('permission:actions,delete_listings');

    // Buildings
    Route::apiResource('buildings', BuildingController::class);
    Route::post('buildings/{id}/listings', [BuildingController::class, 'addListing']);

    // Contracts — granular permission gates on all write actions
    Route::get('contracts/summary', [ContractController::class, 'summary']);
    Route::get('contracts', [ContractController::class, 'index']);
    Route::get('contracts/{id}', [ContractController::class, 'show']);
    Route::post('contracts', [ContractController::class, 'store'])->middleware('permission:actions,create_contracts');
    Route::put('contracts/{id}', [ContractController::class, 'update'])->middleware('permission:actions,edit_contracts');
    Route::post('contracts/{id}/hide', [ContractController::class, 'hide'])->middleware('permission:actions,hide_contracts');
    Route::delete('contracts/{id}', [ContractController::class, 'destroy'])->middleware('permission:actions,delete_contracts');

    Route::apiResource('land-contracts', LandContractController::class);
    Route::apiResource('finance-contracts', FinanceContractController::class);
    Route::apiResource('languages', LanguageController::class);
    Route::apiResource('permissions', PermissionController::class);

    Route::get('map/listings', [MapController::class, 'index']);

    // Image upload (multipart/form-data — avoids JSON body size limits)
    Route::post('upload', [UploadController::class, 'store']);
    Route::delete('upload', [UploadController::class, 'destroy']);
});

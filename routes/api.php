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
    
    Route::apiResource('clients', ClientController::class);
    Route::apiResource('listings', ListingController::class);
    Route::post('listings/{id}/apartments', [ListingController::class, 'addApartment']);
    Route::get('listings/{id}/apartments', [ListingController::class, 'getApartments']);
    Route::delete('listings/{id}/apartments/{aptId}', [ListingController::class, 'removeApartment']);

    // Buildings (one marker per building, many listings inside)
    Route::apiResource('buildings', BuildingController::class);
    Route::post('buildings/{id}/listings', [BuildingController::class, 'addListing']);
    Route::get('contracts/summary', [ContractController::class, 'summary']);
    Route::post('contracts/{id}/hide', [ContractController::class, 'hideContract']);
    Route::post('contracts/{id}/unhide', [ContractController::class, 'unhideContract']);
    Route::apiResource('contracts', ContractController::class);
    Route::apiResource('land-contracts', LandContractController::class);
    Route::apiResource('finance-contracts', FinanceContractController::class);
    Route::apiResource('languages', LanguageController::class);
    Route::apiResource('permissions', PermissionController::class);
    
    Route::get('map/listings', [MapController::class, 'index']);

    // Image upload (multipart/form-data — avoids JSON body size limits)
    Route::post('upload', [UploadController::class, 'store']);
    Route::delete('upload', [UploadController::class, 'destroy']);
});

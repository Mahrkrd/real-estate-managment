<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ClientController;
use App\Http\Controllers\ContractController;
use App\Http\Controllers\PropertyController;
use App\Http\Controllers\SaleController;
use App\Http\Controllers\AdminController;

Route::get('/', function () {
    return response()->json(['status' => 'API is running', 'version' => '1.0.0']);
});

/*
|--------------------------------------------------------------------------
| Protected System Routes
|--------------------------------------------------------------------------
*/
Route::middleware(['auth', 'verified'])->group(function () {

    // 1. Dashboard - Basic Auth
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // 2. Clients - Requires 'clients' page permission
    Route::middleware(['permission:pages,clients'])->group(function () {
        Route::get('/clients', [ClientController::class, 'index'])->name('clients.index');
        Route::post('/clients', [ClientController::class, 'store'])->name('clients.store');
        Route::get('/clients/{client}', [ClientController::class, 'show'])->name('clients.show');
    });

    // 3. Contracts - Requires 'contracts' page permission
    Route::middleware(['permission:pages,contracts'])->group(function () {
        Route::get('/contracts', [ContractController::class, 'archive'])->name('contracts.archive');
        Route::post('/contracts/create', [ContractController::class, 'store'])->name('contracts.store')
            ->middleware('permission:actions,create_contracts'); // Granular action check
        
        Route::get('/contracts/{contract}', [ContractController::class, 'show'])->name('contracts.show');
        Route::delete('/contracts/{contract}', [ContractController::class, 'destroy'])->name('contracts.delete')
            ->middleware('permission:actions,hide_contracts');
    });

    // 4. Map & Listings - Requires 'listings' page permission
    Route::middleware(['permission:pages,listings'])->group(function () {
        Route::get('/listings', [PropertyController::class, 'index'])->name('listings.index');
        Route::get('/map', [PropertyController::class, 'map'])->name('map.index');
        
        Route::delete('/listings/{property}', [PropertyController::class, 'destroy'])->name('listings.delete')
            ->middleware('permission:actions,delete_listings');
    });

    // 5. Sales History - Requires 'archive' page permission
    Route::middleware(['permission:pages,archive'])->group(function () {
        Route::get('/sales-history', [SaleController::class, 'index'])->name('sales.history');
    });

    /*
    |--------------------------------------------------------------------------
    | Super Admin Only - Admin Management
    |--------------------------------------------------------------------------
    | Only Super Admins can manage other admins
    */
    Route::middleware(['role:super_admin'])->prefix('super-admin')->group(function () {
        Route::get('/admins', [AdminController::class, 'index'])->name('admins.index');
        Route::post('/admins', [AdminController::class, 'store'])->name('admins.store');
        Route::get('/admins/{admin}', [AdminController::class, 'show'])->name('admins.show');
        Route::put('/admins/{admin}/permissions', [AdminController::class, 'updatePermissions'])->name('admins.permissions');
    });

});
<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

try {
    echo "Testing Listings Query...\n\n";
    
    // Test 1: Basic count
    $total = App\Models\Listing::count();
    echo "✓ Total listings in database: $total\n";
    
    // Test 2: Count without project_id
    $without_project = App\Models\Listing::whereNull('project_id')->count();
    echo "✓ Listings without project_id: $without_project\n";
    
    // Test 3: Get first user
    $user = App\Models\Admin::first();
    if (!$user) {
        echo "✗ No admin user found!\n";
        exit(1);
    }
    echo "✓ Testing with user: {$user->name} (ID: {$user->id})\n\n";
    
    // Test 4: Simulate the actual query from ListingController
    echo "Simulating ListingController->index() query...\n";
    
    $query = App\Models\Listing::with(['admin', 'salesHistory' => function($q) {
        $q->orderBy('sold_date', 'desc');
    }, 'parentListing', 'apartmentListings' => function($q) {
        $q->with(['salesHistory' => function($sq) {
            $sq->orderBy('sold_date', 'desc');
        }]);
    }])->withCount(['apartmentListings', 'apartmentListings as active_apartment_listings_count' => function($q) {
        $q->where(function($sub) {
            $sub->where('listing_status', 'available')->orWhereNull('listing_status');
        });
    }, 'apartmentListings as archived_apartment_listings_count' => function($q) {
        $q->whereIn('listing_status', ['archived', 'rented']);
    }]);
    
    // Apply the project_id filter
    $query->whereNull('project_id');
    
    // Apply orphan filter
    $query->whereNull('parent_listing_id');
    
    // Apply available status filter
    $query->where(function ($q) {
        $q->where('listing_status', 'available')->orWhereNull('listing_status');
    });
    
    $query->orderByDesc('id');
    
    // Filter by admin for non-super-admin users
    if ($user->role !== 'super_admin') {
        $query->where('admin_id', $user->id);
    }
    
    echo "✓ Query built successfully\n";
    
    // Test 5: Get SQL
    echo "\nGenerated SQL:\n";
    echo $query->toSql() . "\n\n";
    
    // Test 6: Execute count
    echo "Executing count...\n";
    $count = $query->count();
    echo "✓ Count executed successfully: $count results\n\n";
    
    // Test 7: Execute query with pagination
    echo "Executing paginated query (first 10)...\n";
    $results = $query->limit(10)->get();
    echo "✓ Query executed successfully: " . $results->count() . " results\n\n";
    
    // Test 8: Check for favorites
    if ($results->count() > 0) {
        $listingIds = $results->pluck('id')->toArray();
        $favIds = App\Models\Favorite::where('admin_id', $user->id)
            ->whereIn('listing_id', $listingIds)
            ->pluck('listing_id')
            ->toArray();
        echo "✓ Favorites query executed: " . count($favIds) . " favorites\n";
    }
    
    echo "\n✅ ALL TESTS PASSED - No 500 error found!\n";
    echo "\nIf the frontend is showing a 500 error, it might be:\n";
    echo "1. A different endpoint (not /api/listings)\n";
    echo "2. Authentication issue\n";
    echo "3. Frontend-specific error\n";
    echo "4. Caching issue\n";
    
} catch (Exception $e) {
    echo "\n❌ ERROR FOUND!\n\n";
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . "\n";
    echo "Line: " . $e->getLine() . "\n\n";
    echo "Stack Trace:\n";
    echo $e->getTraceAsString() . "\n";
    exit(1);
}

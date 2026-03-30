<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

try {
    echo "Testing ProjectController Query...\n\n";
    
    // Get first project
    $project = App\Models\Project::first();
    if (!$project) {
        echo "No projects found - creating test project...\n";
        $admin = App\Models\Admin::first();
        $project = App\Models\Project::create([
            'admin_id' => $admin->id,
            'name' => 'Test Project',
            'status' => 'active',
        ]);
        echo "✓ Created test project\n";
    } else {
        echo "✓ Found project: {$project->name} (ID: {$project->id})\n";
    }
    
    // Test the actual query from ProjectController->show()
    echo "\nSimulating ProjectController->show() query...\n";
    
    $projectWithRelations = App\Models\Project::with([
        'admin',
        'listings' => function ($q) {
            $q->with(['salesHistory' => function($sq) {
                $sq->orderBy('sold_date', 'desc');
            }])->orderByDesc('id');
        },
        'buildings' => function ($q) {
            $q->with([
                'listings' => function ($lq) {
                    $lq->with(['salesHistory' => function($sq) {
                        $sq->orderBy('sold_date', 'desc');
                    }])->orderBy('created_at', 'asc');
                },
                'admin',
            ])->withCount('listings');
        },
    ])->findOrFail($project->id);
    
    echo "✓ Query executed successfully\n";
    echo "  - Project: {$projectWithRelations->name}\n";
    echo "  - Direct Listings: " . $projectWithRelations->listings->count() . "\n";
    echo "  - Buildings: " . $projectWithRelations->buildings->count() . "\n";
    
    // Check buildings
    foreach ($projectWithRelations->buildings as $building) {
        echo "  - Building: {$building->name}\n";
        echo "    * listings_count attribute: " . ($building->listings_count ?? 'NOT SET') . "\n";
        echo "    * listings relation loaded: " . ($building->relationLoaded('listings') ? 'YES' : 'NO') . "\n";
        if ($building->relationLoaded('listings')) {
            echo "    * actual listings: " . $building->listings->count() . "\n";
        }
    }
    
    // Test JSON serialization
    echo "\nTesting JSON serialization...\n";
    $json = $projectWithRelations->toArray();
    echo "✓ JSON serialization successful\n";
    
    if (isset($json['buildings'][0])) {
        $firstBuilding = $json['buildings'][0];
        echo "  - Building JSON keys: " . implode(', ', array_keys($firstBuilding)) . "\n";
        if (isset($firstBuilding['listings_count'])) {
            echo "  ✓ listings_count is present in JSON: {$firstBuilding['listings_count']}\n";
        } else {
            echo "  ✗ listings_count is MISSING in JSON!\n";
        }
    }
    
    echo "\n✅ PROJECT ENDPOINT TESTS PASSED!\n";
    
} catch (Exception $e) {
    echo "\n❌ ERROR FOUND IN PROJECT ENDPOINT!\n\n";
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . "\n";
    echo "Line: " . $e->getLine() . "\n\n";
    echo "Stack Trace:\n";
    echo $e->getTraceAsString() . "\n";
    exit(1);
}

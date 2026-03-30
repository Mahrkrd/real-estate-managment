<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Http\Controllers\ListingController;
use Illuminate\Http\Request;
use App\Services\ListingService;

// Create a mock request
$request = new Illuminate\Http\Request([
    'page' => 1,
    'per_page' => 12,
    'root_only' => 'true',
    'sort_by' => 'created_at',
    'sort_order' => 'desc'
]);

// Create controller instance
$listingService = app(ListingService::class);
$controller = new ListingController($listingService);

try {
    echo "Testing ListingController@index...\n";
    $response = $controller->index($request);
    
    echo "Status Code: " . $response->getStatusCode() . "\n";
    echo "Response:\n";
    $content = $response->getContent();
    
    // Pretty print JSON
    $decoded = json_decode($content, true);
    if ($decoded) {
        echo json_encode($decoded, JSON_PRETTY_PRINT) . "\n";
        echo "\nTotal items: " . ($decoded['total'] ?? 'N/A') . "\n";
        echo "Items returned: " . count($decoded['data'] ?? []) . "\n";
    } else {
        echo $content . "\n";
    }
} catch (Exception $e) {
    echo "========== ERROR ==========\n";
    echo "Message: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . "\n";
    echo "Line: " . $e->getLine() . "\n";
    echo "\n========== TRACE ==========\n";
    echo $e->getTraceAsString() . "\n";
}

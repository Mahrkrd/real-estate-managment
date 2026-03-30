<?php

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

// Simulate a request to /api/listings
$request = Illuminate\Http\Request::create(
    '/api/listings',
    'GET',
    [
        'page' => 1,
        'per_page' => 12,
        'root_only' => 'true',
        'sort_by' => 'created_at',
        'sort_order' => 'desc'
    ]
);

// Set auth header if needed (optional for testing)
// $request->headers->set('Authorization', 'Bearer YOUR_TOKEN_HERE');

try {
    $response = $app->make(Illuminate\Contracts\Http\Kernel::class)->handle($request);
    
    echo "Status Code: " . $response->getStatusCode() . "\n";
    echo "Response:\n";
    echo $response->getContent() . "\n";
} catch (Exception $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . "\n";
    echo "Line: " . $e->getLine() . "\n";
    echo "Trace:\n" . $e->getTraceAsString() . "\n";
}

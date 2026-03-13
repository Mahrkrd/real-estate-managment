<?php
require 'vendor/autoload.php';
$app = require_once 'bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Admin;
use App\Models\Listing;
use Illuminate\Http\Request;

$user = Admin::where('role', 'super_admin')->first();
$request = Request::create('/api/listings', 'GET');
$request->setUserResolver(function() use ($user) { return $user; });

$controller = app(\App\Http\Controllers\ListingController::class);
$response = $controller->index($request);
$data = $response->getData()->data;

echo "Roots returned: " . count($data) . "\n";
foreach($data as $l) {
    echo "- ID: {$l->id} | Title: {$l->title} | Apt Count: " . ($l->apartment_listings_count ?? 'N/A') . "\n";
}

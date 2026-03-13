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

echo "Super Admin Listings Count: " . count($response->getData()->data) . "\n";
foreach($response->getData()->data as $l) {
    echo "- ID: {$l->id} | Title: {$l->title} | Admin: {$l->admin_id}\n";
}

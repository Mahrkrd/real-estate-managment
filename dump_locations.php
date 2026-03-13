<?php
require 'vendor/autoload.php';
$app = require_once 'bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Listing;
$out = '';
foreach(Listing::all() as $l) {
    $out .= "ID: {$l->id} | Title: {$l->title} | Lat: " . ($l->lat ?? 'NULL') . " | Lng: " . ($l->lng ?? 'NULL') . "\n";
}
file_put_contents('listings_locations.txt', $out);
echo "Done\n";

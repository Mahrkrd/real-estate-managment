<?php
require 'vendor/autoload.php';
$app = require_once 'bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Listing;
$out = '';
foreach(Listing::all() as $l) {
    $out .= "ID: {$l->id} | Title: {$l->title} | Admin: {$l->admin_id} | Parent: " . ($l->parent_listing_id ?? 'NULL') . " | Status: {$l->listing_status}\n";
}
file_put_contents('listings_dump.txt', $out);
echo "Done\n";

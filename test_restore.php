<?php
require_once 'vendor/autoload.php';
$app = require_once 'bootstrap/app.php';
$kernel = $app->make(\Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();
$listing = \App\Models\Listing::find(4);
echo 'Before: ' . $listing->listing_status . ' | Price: ' . $listing->price . PHP_EOL;
$listing->update(['listing_status' => 'available', 'price' => 99999, 'owner_name' => 'TestOwner', 'owner_phone' => '1234567']);
$listing->refresh();
echo 'After: ' . $listing->listing_status . ' | Price: ' . $listing->price . PHP_EOL;
// Reset it back
$listing->update(['listing_status' => 'archived', 'price' => 6554646]);
echo 'Reset back to archived' . PHP_EOL;

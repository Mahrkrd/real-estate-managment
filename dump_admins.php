<?php
require 'vendor/autoload.php';
$app = require_once 'bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Admin;
$out = '';
foreach(Admin::all() as $a) {
    $out .= "ID: {$a->id} | Name: {$a->name} | Role: {$a->role}\n";
}
file_put_contents('admins_dump.txt', $out);
echo "Done\n";

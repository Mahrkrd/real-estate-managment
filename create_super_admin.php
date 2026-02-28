<?php

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use App\Models\Admin;

require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';

$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$admin = Admin::updateOrCreate(
    ['email' => '4mb.soft@gmail.com'],
    [
        'admin_number' => 'SA-' . Str::random(6),
        'name' => 'Super Admin',
        'password' => Hash::make('4mbsoft321'),
        'role' => 'super_admin',
        'status' => 'active',
        'system_language' => 'en',
        'contract_language' => 'en',
    ]
);

echo "Super Admin Created Successfully with email 4mb.soft@gmail.com and password 4mbsoft321\n";

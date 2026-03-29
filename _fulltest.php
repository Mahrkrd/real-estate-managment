<?php
// Full end-to-end connectivity test
echo "=== TEST 1: Backend Direct ===\n";
$ch = curl_init('https://real-estate-managment.test/api/me');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_SSL_VERIFYPEER => false,
    CURLOPT_SSL_VERIFYHOST => 0,
    CURLOPT_TIMEOUT => 5,
    CURLOPT_HTTPHEADER => ['Accept: application/json'],
]);
$body = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
echo "HTTP $code -> " . substr($body, 0, 100) . "\n\n";

echo "=== TEST 2: Proxy GET /backend-api/me ===\n";
$ch = curl_init('http://localhost:3000/backend-api/me');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 10,
    CURLOPT_HTTPHEADER => ['Accept: application/json'],
]);
$body = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$err  = curl_error($ch);
echo "HTTP $code" . ($err ? " [ERR: $err]" : "") . " -> " . substr($body, 0, 200) . "\n\n";

echo "=== TEST 3: Proxy POST /backend-api/owners (authenticated) ===\n";
require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();
$admin = \App\Models\Admin::first();
$token = $admin->createToken('conn-test')->plainTextToken;

$ch = curl_init('http://localhost:3000/backend-api/owners');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode([
        'name'  => 'ConnTest ' . time(),
        'phone' => '0555' . rand(100000, 999999),
    ]),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 10,
    CURLOPT_HTTPHEADER => [
        'Accept: application/json',
        'Content-Type: application/json',
        "Authorization: Bearer $token",
    ],
]);
$body = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$err  = curl_error($ch);
echo "HTTP $code" . ($err ? " [ERR: $err]" : "") . " -> " . substr($body, 0, 300) . "\n";

$admin->tokens()->where('name', 'conn-test')->delete();
\App\Models\Owner::where('name', 'like', 'ConnTest%')->delete();
echo "\nDone.\n";

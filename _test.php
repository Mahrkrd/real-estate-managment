<?php
// Test various port 60 Host header combinations  
$tests = [
    ['http://127.0.0.1:60/api/me', ['Accept: application/json']],
    ['http://127.0.0.1:60/api/me', ['Accept: application/json', 'Host: real-estate-managment.test']],
    ['http://real-estate-managment.test:60/api/me', ['Accept: application/json']],
];

foreach ($tests as $i => [$url, $headers]) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER=>1, CURLOPT_TIMEOUT=>5, CURLOPT_HTTPHEADER=>$headers]);
    $b = curl_exec($ch); $c = curl_getinfo($ch, CURLINFO_HTTP_CODE); $e = curl_error($ch);
    $n = $i + 1;
    echo "$n) $url (headers: " . implode(', ', $headers) . ")\n";
    echo "   HTTP $c";
    if ($e) echo " [Error: $e]";
    echo " → " . substr($b, 0, 100) . "\n\n";
}



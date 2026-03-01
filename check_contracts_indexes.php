<?php
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$indexes = DB::select('SHOW INDEX FROM contracts');
foreach ($indexes as $index) {
    if ($index->Non_unique == 0) {
        echo "Table: {$index->Table}, Key_name: {$index->Key_name}, Column: {$index->Column_name}, Non_unique: {$index->Non_unique}\n";
    }
}

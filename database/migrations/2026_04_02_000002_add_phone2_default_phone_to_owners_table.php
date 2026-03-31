<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('owners')) {
            Schema::table('owners', function (Blueprint $table) {
                if (!Schema::hasColumn('owners', 'phone2')) {
                    $table->string('phone2')->nullable()->after('phone');
                }
                if (!Schema::hasColumn('owners', 'default_phone')) {
                    $table->string('default_phone')->nullable()->after('phone2');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('owners')) {
            Schema::table('owners', function (Blueprint $table) {
                $cols = [];
                if (Schema::hasColumn('owners', 'phone2')) $cols[] = 'phone2';
                if (Schema::hasColumn('owners', 'default_phone')) $cols[] = 'default_phone';
                if (!empty($cols)) $table->dropColumn($cols);
            });
        }
    }
};

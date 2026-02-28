<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('listings', function (Blueprint $table) {
            $table->string('country')->nullable()->after('city');
            $table->string('district')->nullable()->after('country');
            $table->string('full_address')->nullable()->after('district');
        });
    }

    public function down(): void
    {
        Schema::table('listings', function (Blueprint $table) {
            $table->dropColumn(['country', 'district', 'full_address']);
        });
    }
};

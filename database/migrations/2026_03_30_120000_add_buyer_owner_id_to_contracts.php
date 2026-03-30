<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('contracts', function (Blueprint $table) {
            $table->foreignId('buyer_owner_id')->nullable()->after('owner_id')
                  ->constrained('owners')->onDelete('set null');
            $table->index('buyer_owner_id');
        });
    }

    public function down(): void
    {
        Schema::table('contracts', function (Blueprint $table) {
            $table->dropForeign(['buyer_owner_id']);
            $table->dropIndex(['buyer_owner_id']);
            $table->dropColumn('buyer_owner_id');
        });
    }
};

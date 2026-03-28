<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('buildings', function (Blueprint $table) {
            // Link a building to a project (nullable so existing buildings are unaffected)
            $table->foreignId('project_id')->nullable()->constrained('projects')->nullOnDelete()->after('admin_id');
            // Priority for ordering buildings within a project (0 = highest priority)
            $table->unsignedSmallInteger('priority')->default(0)->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('buildings', function (Blueprint $table) {
            $table->dropForeign(['project_id']);
            $table->dropColumn(['project_id', 'priority']);
        });
    }
};

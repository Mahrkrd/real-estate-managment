<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Guard: only add if column doesn't already exist
        if (!Schema::hasColumn('contracts', 'buyer_owner_id')) {
            Schema::table('contracts', function (Blueprint $table) {
                // Plain nullable integer — no FK constraint here because owners table
                // may not exist yet at this point in the migration order.
                // Application-level integrity is enforced by the Owner model.
                $table->unsignedBigInteger('buyer_owner_id')->nullable()->after('admin_id');
                $table->index('buyer_owner_id');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('contracts', 'buyer_owner_id')) {
            Schema::table('contracts', function (Blueprint $table) {
                $table->dropIndex(['buyer_owner_id']);
                $table->dropColumn('buyer_owner_id');
            });
        }
    }
};

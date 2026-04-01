<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add seller_owner_id to listings table.
     *
     * For a SALE archive:  seller_owner_id = original seller's owner_id  (owner_id becomes buyer)
     * For a RENT archive:  seller_owner_id = tenant's owner_id           (owner_id stays as landlord)
     *
     * Both the primary owner (owner_id) AND the secondary party (seller_owner_id) can see the
     * archived listing in their profiles. On restore the column is cleared.
     */
    public function up(): void
    {
        Schema::table('listings', function (Blueprint $table) {
            $table->unsignedBigInteger('seller_owner_id')
                  ->nullable()
                  ->after('owner_id');

            $table->foreign('seller_owner_id')
                  ->references('id')
                  ->on('owners')
                  ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('listings', function (Blueprint $table) {
            $table->dropForeign(['seller_owner_id']);
            $table->dropColumn('seller_owner_id');
        });
    }
};

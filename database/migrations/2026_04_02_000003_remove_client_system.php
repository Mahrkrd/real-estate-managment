<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Remove client_id FK and column from contracts
        if (Schema::hasColumn('contracts', 'client_id')) {
            Schema::table('contracts', function (Blueprint $table) {
                // Drop FK constraint if it exists
                try {
                    $table->dropForeign(['client_id']);
                } catch (\Throwable $e) {
                    // No FK to drop — safe to continue
                }
            });

            // Drop the index in a separate Schema::table call so SQLite can rebuild cleanly
            if (Schema::hasIndex('contracts', 'contracts_client_id_index')) {
                Schema::table('contracts', function (Blueprint $table) {
                    $table->dropIndex('contracts_client_id_index');
                });
            }

            Schema::table('contracts', function (Blueprint $table) {
                $table->dropColumn('client_id');
            });
        }

        // Drop the clients table
        Schema::dropIfExists('clients');
    }

    public function down(): void
    {
        // Recreate clients table
        Schema::create('clients', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('client_number')->unique();
            $table->string('name');
            $table->string('phone')->unique();
            $table->string('address')->nullable();
            $table->text('notes')->nullable();
            $table->json('purchases')->nullable();
            $table->timestamps();
        });

        // Re-add client_id to contracts
        Schema::table('contracts', function (Blueprint $table) {
            $table->unsignedBigInteger('client_id')->nullable()->after('owner_id');
        });
    }
};

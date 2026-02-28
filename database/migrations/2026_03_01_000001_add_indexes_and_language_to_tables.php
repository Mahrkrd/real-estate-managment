<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Performance indexes for large datasets (15,000+ listings, 1,000+ contracts)
        Schema::table('listings', function (Blueprint $table) {
            if (!$this->hasIndex('listings', 'listings_admin_id_index')) {
                $table->index('admin_id');
            }
            if (!$this->hasIndex('listings', 'listings_status_index')) {
                $table->index('status');
            }
            if (!$this->hasIndex('listings', 'listings_type_index')) {
                $table->index('type');
            }
            if (!$this->hasIndex('listings', 'listings_listing_status_index')) {
                $table->index('listing_status');
            }
            if (!$this->hasIndex('listings', 'listings_city_index')) {
                $table->index('city');
            }
        });

        Schema::table('contracts', function (Blueprint $table) {
            if (!$this->hasIndex('contracts', 'contracts_admin_id_index')) {
                $table->index('admin_id');
            }
            if (!$this->hasIndex('contracts', 'contracts_client_id_index')) {
                $table->index('client_id');
            }
            if (!$this->hasIndex('contracts', 'contracts_contract_date_index')) {
                $table->index('contract_date');
            }
            // Add language column for multi-language contract support
            if (!Schema::hasColumn('contracts', 'language')) {
                $table->string('language')->default('en')->after('status');
            }
        });

        Schema::table('clients', function (Blueprint $table) {
            if (!$this->hasIndex('clients', 'clients_phone_index')) {
                $table->index('phone');
            }
        });

        Schema::table('admins', function (Blueprint $table) {
            if (!$this->hasIndex('admins', 'admins_role_index')) {
                $table->index('role');
            }
            if (!$this->hasIndex('admins', 'admins_status_index')) {
                $table->index('status');
            }
        });
    }

    public function down(): void
    {
        Schema::table('listings', function (Blueprint $table) {
            $table->dropIndex(['admin_id']);
            $table->dropIndex(['status']);
            $table->dropIndex(['type']);
            $table->dropIndex(['listing_status']);
            $table->dropIndex(['city']);
        });

        Schema::table('contracts', function (Blueprint $table) {
            $table->dropIndex(['admin_id']);
            $table->dropIndex(['client_id']);
            $table->dropIndex(['contract_date']);
            if (Schema::hasColumn('contracts', 'language')) {
                $table->dropColumn('language');
            }
        });

        Schema::table('clients', function (Blueprint $table) {
            $table->dropIndex(['phone']);
        });

        Schema::table('admins', function (Blueprint $table) {
            $table->dropIndex(['role']);
            $table->dropIndex(['status']);
        });
    }

    private function hasIndex(string $table, string $index): bool
    {
        $indexes = \Illuminate\Support\Facades\DB::select("SHOW INDEX FROM `{$table}` WHERE Key_name = '{$index}'");
        return count($indexes) > 0;
    }
};

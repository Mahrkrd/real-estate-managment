<?php
/*
 * Created by Antigravity
 */

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Add to admins table (which is what the Admin model uses)
        Schema::table('admins', function (Blueprint $table) {
            $table->string('office_name')->nullable();
            $table->string('phone_1')->nullable();
            $table->string('phone_2')->nullable();
            $table->string('manager_name')->nullable();
            $table->string('address')->nullable();
            $table->string('office_logo')->nullable();
        });

        // Clean up: Remove from users table where they were added by mistake
        if (Schema::hasColumn('users', 'office_name')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn([
                    'office_name',
                    'phone_1',
                    'phone_2',
                    'manager_name',
                    'address',
                    'office_logo',
                ]);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('admins', function (Blueprint $table) {
            $table->dropColumn([
                'office_name',
                'phone_1',
                'phone_2',
                'manager_name',
                'address',
                'office_logo',
            ]);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('office_name')->nullable();
            $table->string('phone_1')->nullable();
            $table->string('phone_2')->nullable();
            $table->string('manager_name', )->nullable();
            $table->string('address')->nullable();
            $table->string('office_logo')->nullable();
        });
    }
};

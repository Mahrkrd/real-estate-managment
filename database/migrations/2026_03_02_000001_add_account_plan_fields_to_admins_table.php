<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('admins', function (Blueprint $table) {
            // account_plan: 'trial' (10 days) or 'yearly' (1 year)
            $table->string('account_plan')->default('yearly')->after('status');
            // When the current plan started
            $table->timestamp('plan_started_at')->nullable()->after('account_plan');
            // When the current plan expires
            $table->timestamp('plan_expires_at')->nullable()->after('plan_started_at');
            // Whether the account is suspended by super admin (e.g. non-payment)
            $table->boolean('is_suspended')->default(false)->after('plan_expires_at');
        });
    }

    public function down(): void
    {
        Schema::table('admins', function (Blueprint $table) {
            $table->dropColumn(['account_plan', 'plan_started_at', 'plan_expires_at', 'is_suspended']);
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

/**
 * Drop the legacy `users` table.
 *
 * This table was a Laravel skeleton leftover — never used for authentication.
 * Auth uses the `admins` table via App\Models\Admin (see config/auth.php).
 * The `password_reset_tokens` and `sessions` tables are NOT dropped — they
 * are still referenced by the auth/session subsystem.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('users');
    }

    public function down(): void
    {
        Schema::create('users', function (\Illuminate\Database\Schema\Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password');
            $table->rememberToken();
            $table->timestamps();
        });
    }
};

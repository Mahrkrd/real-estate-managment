<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Add new columns
        Schema::table('admins', function (Blueprint $table) {
            $table->json('languages')->nullable()->after('is_suspended');
            $table->string('default_language')->default('badini')->after('languages');
        });

        // 2. Migrate existing data from old columns to new ones
        $admins = DB::table('admins')->get();
        foreach ($admins as $admin) {
            $permissions = $admin->permissions ? json_decode($admin->permissions, true) : [];
            $languages = [];

            // Collect enabled system languages from old permissions
            $sysLangs = $permissions['systemLanguages'] ?? [];
            $ctrLangs = $permissions['contractLanguages'] ?? [];

            // Map old codes to new codes
            $codeMap = [
                'badini' => 'badini',
                'sorani' => 'sorani',
                'ar' => 'ar',
                'en' => 'en',
                'tr' => 'tr',
            ];

            foreach ($codeMap as $old => $new) {
                if (!empty($sysLangs[$old]) || !empty($ctrLangs[$old])) {
                    $languages[] = $new;
                }
            }

            // If no languages found, default to all
            if (empty($languages)) {
                $languages = ['badini', 'sorani', 'ar', 'en', 'tr'];
            }

            // Map old default language
            $oldDefault = $admin->system_language ?? 'en';
            $defaultLang = $codeMap[$oldDefault] ?? $oldDefault;
            // Ensure default is in languages list
            if (!in_array($defaultLang, $languages)) {
                $defaultLang = $languages[0];
            }

            DB::table('admins')->where('id', $admin->id)->update([
                'languages' => json_encode(array_values(array_unique($languages))),
                'default_language' => $defaultLang,
            ]);
        }

        // 3. Drop old columns
        Schema::table('admins', function (Blueprint $table) {
            $table->dropColumn(['system_language', 'contract_language', 'permissions']);
        });

        // 4. Drop old permission tables
        Schema::dropIfExists('admin_permission');
        Schema::dropIfExists('permissions');
    }

    public function down(): void
    {
        // Restore old columns
        Schema::table('admins', function (Blueprint $table) {
            $table->string('system_language')->default('en')->after('is_suspended');
            $table->string('contract_language')->default('en')->after('system_language');
            $table->json('permissions')->nullable()->after('contract_language');
        });

        // Drop new columns
        Schema::table('admins', function (Blueprint $table) {
            $table->dropColumn(['languages', 'default_language']);
        });

        // Recreate permissions tables
        Schema::create('permissions', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('category')->nullable();
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('admin_permission', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admin_id')->constrained('admins')->onDelete('cascade');
            $table->foreignId('permission_id')->constrained('permissions')->onDelete('cascade');
            $table->timestamps();
        });
    }
};

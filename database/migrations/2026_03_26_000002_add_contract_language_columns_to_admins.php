<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('admins', function (Blueprint $table) {
            $table->json('contract_languages')->nullable()->after('languages');
            $table->string('default_contract_language')->default('badini')->after('default_language');
        });

        $admins = DB::table('admins')->get();
        foreach ($admins as $admin) {
            $languages = [];
            try {
                $languages = is_string($admin->languages) ? json_decode($admin->languages, true) ?? [] : ($admin->languages ?? []);
            } catch (\Throwable $e) {
                $languages = [];
            }

            if (empty($languages)) {
                $languages = ['badini', 'sorani', 'ar', 'en', 'tr'];
            }

            DB::table('admins')->where('id', $admin->id)->update([
                'contract_languages' => json_encode($languages),
                'default_contract_language' => $admin->default_language ?? 'badini',
            ]);
        }
    }

    public function down(): void
    {
        Schema::table('admins', function (Blueprint $table) {
            $table->dropColumn(['contract_languages', 'default_contract_language']);
        });
    }
};

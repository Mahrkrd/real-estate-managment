<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     *
     * Run after a fresh migration:
     *   php artisan migrate:fresh --seed --force
     */
    public function run(): void
    {
        // Create the master super admin account
        DB::table('admins')->insert([
            'admin_number'               => 'ADM-00001',
            'name'                       => 'Super Admin',
            'email'                      => '4mbsoft@gmail.com',
            'password'                   => Hash::make('4mbsoft321'),
            'role'                       => 'super_admin',
            'status'                     => 'active',
            'account_plan'               => 'yearly',
            'plan_started_at'            => now(),
            'plan_expires_at'            => now()->addYear(),
            'is_suspended'               => false,
            'languages'                  => json_encode(['badini','sorani','ar','en','tr']),
            'contract_languages'         => json_encode(['badini','sorani','ar','en','tr']),
            'default_language'           => 'en',
            'default_contract_language'  => 'en',
            'office_name'                => 'Super Office',
            'phone_1'                    => null,
            'phone_2'                    => null,
            'manager_name'               => null,
            'address'                    => null,
            'office_logo'                => null,
            'created_at'                 => now(),
            'updated_at'                 => now(),
        ]);

        $this->call(ListingTypeSeeder::class);

        $this->command->info('✅ Database ready. Super admin created.');
        $this->command->info('   Email   : 4mbsoft@gmail.com');
        $this->command->info('   Password: 4mbsoft321');
    }
}

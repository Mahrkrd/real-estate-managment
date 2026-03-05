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
            'admin_number'      => 'ADM-00001',
            'name'              => 'Super Admin',
            'email'             => '4mb.soft@gmail.com',
            'password'          => Hash::make('4mbsoft321'),
            'role'              => 'super_admin',
            'status'            => 'active',
            'system_language'   => 'en',
            'contract_language' => 'ku',
            'permissions'       => json_encode([
                'pages' => [
                    'dashboard' => true,
                    'listings'  => true,
                    'clients'   => true,
                    'contracts' => true,
                    'map'       => true,
                    'archive'   => true,
                    'favorites' => true,
                    'admins'    => true,
                    'trash'     => true,
                ],
                'actions' => [
                    'create_listings'  => true,
                    'edit_listings'    => true,
                    'delete_listings'  => true,
                    'create_contracts' => true,
                    'edit_contracts'   => true,
                    'hide_contracts'   => true,
                    'delete_contracts' => false,  // Super Admin cannot delete contracts by design
                    'restore_listings' => true,
                    'view_only'        => false,
                ],
                'systemLanguages'  => ['badini' => true, 'sorani' => true, 'ar' => true, 'en' => true, 'tr' => true],
                'contractLanguages'=> ['badini' => true, 'sorani' => true, 'ar' => true, 'en' => true, 'tr' => true],
            ]),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->command->info('✅ Database ready. Super admin created.');
        $this->command->info('   Email   : 4mb.soft@gmail.com');
        $this->command->info('   Password: 4mbsoft321');
    }
}

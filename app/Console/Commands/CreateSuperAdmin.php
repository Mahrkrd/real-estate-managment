<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class CreateSuperAdmin extends Command
{
    protected $signature   = 'admin:create-super';
    protected $description = 'Create or repair the master Super Admin account';

    public function handle(): int
    {
        $email       = '4mb.soft@gmail.com';
        $password    = '4mbsoft321';
        $name        = 'Super Admin';
        $adminNumber = 'ADM-00001';

        $permissions = json_encode([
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
                'reports'   => true,
                'sold'      => true,
            ],
            'actions' => [
                'create'          => true,
                'edit'            => true,
                'delete'          => true,
                'create_contracts'=> true,
                'edit_contracts'  => true,
                'hide_contracts'  => true,
                'delete_listings' => true,
                'view_only'       => false,
            ],
            'systemLanguages' => [
                'badini' => true,
                'sorani' => true,
                'ar'     => true,
                'en'     => true,
                'tr'     => true,
            ],
            'contractLanguages' => [
                'badini' => true,
                'sorani' => true,
                'ar'     => true,
                'en'     => true,
                'tr'     => true,
            ],
        ]);

        $existing = DB::table('admins')->where('email', $email)->first();

        if ($existing) {
            // Update to ensure credentials, role, and permissions are correct
            DB::table('admins')->where('email', $email)->update([
                'password'          => Hash::make($password),
                'role'              => 'super_admin',
                'status'            => 'active',
                'name'              => $name,
                'permissions'       => $permissions,
                'updated_at'        => now(),
            ]);

            $this->info('✅ Super Admin already existed — credentials, role and permissions have been verified and updated.');
        } else {
            DB::table('admins')->insert([
                'admin_number'      => $adminNumber,
                'name'              => $name,
                'email'             => $email,
                'password'          => Hash::make($password),
                'role'              => 'super_admin',
                'status'            => 'active',
                'system_language'   => 'en',
                'contract_language' => 'ku',
                'permissions'       => $permissions,
                'created_at'        => now(),
                'updated_at'        => now(),
            ]);

            $this->info('✅ Super Admin account created successfully.');
        }

        $this->line('');
        $this->line('   Email    : ' . $email);
        $this->line('   Password : ' . $password);
        $this->line('   Role     : super_admin');
        $this->line('   Status   : active');
        $this->line('');
        $this->info('✔ Password hashed securely (bcrypt)');
        $this->info('✔ Full system access granted');
        $this->info('✔ Ready to log in and manage the entire system');

        return self::SUCCESS;
    }
}

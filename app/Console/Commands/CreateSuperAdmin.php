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
        $email       = '4mbsoft@gmail.com';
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

        $existing = DB::table('admins')->where('admin_number', $adminNumber)->orWhere('email', $email)->first();

        $payload = [
            'admin_number'              => $adminNumber,
            'name'                      => $name,
            'email'                     => $email,
            'password'                  => Hash::make($password),
            'role'                      => 'super_admin',
            'status'                    => 'active',
            'account_plan'              => 'yearly',
            'plan_started_at'           => now(),
            'plan_expires_at'           => now()->addYear(),
            'is_suspended'              => false,
            'languages'                 => json_encode(['badini','sorani','ar','en','tr']),
            'contract_languages'        => json_encode(['badini','sorani','ar','en','tr']),
            'default_language'          => 'en',
            'default_contract_language' => 'en',
            'office_name'               => 'Super Office',
            'phone_1'                   => null,
            'phone_2'                   => null,
            'manager_name'              => null,
            'address'                   => null,
            'office_logo'               => null,
            'updated_at'                => now(),
        ];

        if ($existing) {
            DB::table('admins')->where('id', $existing->id)->update($payload);
            $this->info('✅ Super Admin already existed — credentials, role and status have been verified and updated.');
        } else {
            $payload['created_at'] = now();
            DB::table('admins')->insert($payload);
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

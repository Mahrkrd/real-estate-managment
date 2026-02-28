<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class TestDataSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Create Admins
        $this->command->info('Creating 1001 admins...');
        $admins = \App\Models\Admin::factory()->count(1001)->create();
        $adminIds = $admins->pluck('id');

        // 2. Create Clients
        $this->command->info('Creating 2000 clients...');
        $clients = \App\Models\Client::factory()->count(2000)->create();
        $clientIds = $clients->pluck('id');

        // 3. Create Listings
        $this->command->info('Creating 15001 listings...');
        // Create in batches to avoid memory heavy objects
        for ($i = 0; $i < 3; $i++) {
            \App\Models\Listing::factory()->count(5000)->create([
                'admin_id' => fn() => $adminIds->random()
            ]);
        }
        \App\Models\Listing::factory()->count(1)->create([
            'admin_id' => fn() => $adminIds->random()
        ]);
        
        $listingIds = \App\Models\Listing::pluck('id');

        // 4. Create Contracts
        $this->command->info('Creating 1001 contracts...');
        for ($j = 0; $j < 1001; $j++) {
            $contract = \App\Models\Contract::factory()->create([
                'admin_id' => $adminIds->random(),
                'client_id' => $clientIds->random(),
                'listing_id' => $listingIds->random(),
            ]);

            // Add sub-contracts based on type
            if ($contract->contract_type === 'land') {
                \App\Models\LandContract::factory()->create(['contract_id' => $contract->id]);
            } elseif ($contract->contract_type === 'finance') {
                \App\Models\FinanceContract::factory()->create(['contract_id' => $contract->id]);
            }
        }
    }
}

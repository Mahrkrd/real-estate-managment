<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RestoreEssentialDataSeeder extends Seeder
{
    public function run(): void
    {
        // ── Super Admin ──────────────────────────────────────
        DB::table('admins')->insert([
            'id'                       => 1,
            'admin_number'             => 'ADM-00001',
            'name'                     => 'Super Admin',
            'email'                    => '4mbsoft@gmail.com',
            'password'                 => '$2y$12$TZKRsMTOOKNxyF3hu79qHOQ3O9EiG0qUwg3fAuRG8giQ4EMOnNqBC',
            'role'                     => 'super_admin',
            'status'                   => 'active',
            'account_plan'             => 'yearly',
            'plan_started_at'          => '2026-04-11 08:57:35',
            'plan_expires_at'          => '2027-04-11 08:57:35',
            'is_suspended'             => 0,
            'languages'                => json_encode(['badini','sorani','ar','en','tr']),
            'contract_languages'       => json_encode(['badini','sorani','ar','en','tr']),
            'default_language'         => 'en',
            'default_contract_language'=> 'en',
            'office_name'              => 'Super Office',
            'created_at'               => '2026-04-11 08:57:35',
            'updated_at'               => '2026-04-11 08:57:35',
        ]);

        // ── Listing Types ────────────────────────────────────
        $types = [
            [1,  'House',           'house',           'residential', '🏠', ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','year_built','balcony'],           1,  1, 0, null],
            [2,  'Villa',           'villa',           'residential', '🏡', ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','year_built','balcony'],           2,  1, 0, null],
            [3,  'Chalet',          'chalet',          'residential', '🏕️', ['area','price','bedrooms','bathrooms','rooms','furnished','balcony'],                                           3,  0, 0, null],
            [4,  'Duplex',          'duplex',          'residential', '🏘️', ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','year_built','balcony'],           4,  0, 0, null],
            [5,  'Townhouse',       'townhouse',       'residential', '🏚️', ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','year_built','balcony'],           5,  0, 0, null],
            [6,  'Apartment',       'apartment',       'residential', '🏢', ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','balcony','unit_number'],         10, 1, 1, 'building'],
            [7,  'Studio',          'studio',          'residential', '🛋️', ['area','price','bathrooms','floors','facing','furnished','balcony','unit_number'],                            11, 1, 1, 'building'],
            [8,  'Penthouse',       'penthouse',       'residential', '🌆', ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','balcony','unit_number'],         12, 0, 1, 'building'],
            [9,  'Loft',            'loft',            'residential', '🪟', ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','balcony','unit_number'],         13, 0, 1, 'building'],
            [10, 'Building',        'building',        'commercial',  '🏗️', ['area','price','floors','year_built'],                                                                        20, 1, 0, null],
            [11, 'Warehouse',       'warehouse',       'commercial',  '🏭', ['area','price','floors','year_built'],                                                                        21, 0, 0, null],
            [12, 'Hotel',           'hotel',           'commercial',  '🏨', ['area','price','rooms','floors','year_built'],                                                                22, 1, 0, null],
            [13, 'Mall',            'mall',            'commercial',  '🛒', ['area','price','floors','year_built'],                                                                        23, 1, 0, null],
            [14, 'Garage',          'garage',          'commercial',  '🅿️', ['area','price'],                                                                                             24, 1, 0, null],
            [15, 'Office',          'office',          'commercial',  '💼', ['area','price','rooms','bathrooms','floors','furnished','unit_number'],                                       30, 1, 1, 'building'],
            [16, 'Shop',            'shop',            'commercial',  '🏪', ['area','price','floors','unit_number'],                                                                       31, 1, 1, 'building'],
            [17, 'Clinic',          'clinic',          'commercial',  '🏥', ['area','price','rooms','bathrooms','floors','furnished','unit_number'],                                       32, 1, 1, 'building'],
            [18, 'Restaurant',      'restaurant',      'commercial',  '🍽️', ['area','price','rooms','floors','unit_number'],                                                              33, 1, 1, 'building'],
            [19, 'Salon',           'salon',           'commercial',  '💇', ['area','price','rooms','floors','unit_number'],                                                               34, 1, 1, 'building'],
            [20, 'Gym',             'gym',             'commercial',  '🏋️', ['area','price','rooms','bathrooms','floors','unit_number'],                                                  35, 1, 1, 'building'],
            [21, 'Storage',         'storage',         'commercial',  '📦', ['area','price','floors','unit_number'],                                                                       36, 1, 1, 'building'],
            [22, 'Land',            'land',            'land',        '🌍', ['area','price','area_number','facing'],                                                                       40, 1, 0, null],
            [23, 'Farm',            'farm',            'land',        '🌾', ['area','price','area_number'],                                                                                41, 1, 0, null],
            [24, 'Commercial Land', 'commercial-land', 'land',        '🏗️', ['area','price','area_number','facing'],                                                                       42, 0, 0, null],
            [25, 'Garden',          'garden',          'land',        '🌳', ['area','price','area_number'],                                                                                43, 0, 0, null],
        ];

        foreach ($types as [$id, $name, $slug, $category, $icon, $fields, $sort, $active, $subunit, $parent]) {
            DB::table('listing_types')->insert([
                'id'               => $id,
                'name'             => $name,
                'slug'             => $slug,
                'category'         => $category,
                'icon'             => $icon,
                'allowed_fields'   => json_encode($fields),
                'sort_order'       => $sort,
                'is_active'        => $active,
                'is_subunit'       => $subunit,
                'parent_type_slug' => $parent,
                'created_at'       => '2026-04-11 09:03:24',
                'updated_at'       => '2026-04-11 09:03:24',
            ]);
        }

        $this->command->info('Super admin and 25 listing types restored successfully.');
    }
}

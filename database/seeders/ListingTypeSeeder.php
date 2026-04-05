<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\ListingType;

class ListingTypeSeeder extends Seeder
{
    /**
     * All allowed fields available on the listings table.
     * Each type declares which subset is relevant so the UI can
     * hide irrelevant inputs automatically.
     * 
     * is_subunit: TRUE means this type can ONLY be created inside a Building (not standalone)
     * parent_type_slug: The parent type (usually 'building')
     */
    private array $types = [
        // ── Residential (Main Listings) ──────────────────────────────
        [
            'name'           => 'House',
            'slug'           => 'house',
            'category'       => 'residential',
            'icon'           => '🏠',
            'sort_order'     => 1,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','year_built','balcony'],
        ],
        [
            'name'           => 'Villa',
            'slug'           => 'villa',
            'category'       => 'residential',
            'icon'           => '🏡',
            'sort_order'     => 2,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','year_built','balcony'],
        ],
        [
            'name'           => 'Chalet',
            'slug'           => 'chalet',
            'category'       => 'residential',
            'icon'           => '🏕️',
            'sort_order'     => 3,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','bedrooms','bathrooms','rooms','furnished','balcony'],
        ],
        [
            'name'           => 'Duplex',
            'slug'           => 'duplex',
            'category'       => 'residential',
            'icon'           => '🏘️',
            'sort_order'     => 4,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','year_built','balcony'],
        ],
        [
            'name'           => 'Townhouse',
            'slug'           => 'townhouse',
            'category'       => 'residential',
            'icon'           => '🏚️',
            'sort_order'     => 5,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','year_built','balcony'],
        ],
        // ── Sub-Units (ONLY inside Building) ────────────────────────
        [
            'name'           => 'Apartment',
            'slug'           => 'apartment',
            'category'       => 'residential',
            'icon'           => '🏢',
            'sort_order'     => 10,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','balcony','unit_number'],
        ],
        [
            'name'           => 'Studio',
            'slug'           => 'studio',
            'category'       => 'residential',
            'icon'           => '🛋️',
            'sort_order'     => 11,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','bathrooms','floors','facing','furnished','balcony','unit_number'],
        ],
        [
            'name'           => 'Penthouse',
            'slug'           => 'penthouse',
            'category'       => 'residential',
            'icon'           => '🌆',
            'sort_order'     => 12,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','balcony','unit_number'],
        ],
        [
            'name'           => 'Loft',
            'slug'           => 'loft',
            'category'       => 'residential',
            'icon'           => '🪟',
            'sort_order'     => 13,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','balcony','unit_number'],
        ],
        // ── Commercial (Main) ────────────────────────────────────────
        [
            'name'           => 'Building',
            'slug'           => 'building',
            'category'       => 'commercial',
            'icon'           => '🏗️',
            'sort_order'     => 20,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','floors','year_built'],
        ],
        [
            'name'           => 'Warehouse',
            'slug'           => 'warehouse',
            'category'       => 'commercial',
            'icon'           => '🏭',
            'sort_order'     => 21,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','floors','year_built'],
        ],
        [
            'name'           => 'Hotel',
            'slug'           => 'hotel',
            'category'       => 'commercial',
            'icon'           => '🏨',
            'sort_order'     => 22,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','rooms','floors','year_built'],
        ],
        [
            'name'           => 'Mall',
            'slug'           => 'mall',
            'category'       => 'commercial',
            'icon'           => '🛒',
            'sort_order'     => 23,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','floors','year_built'],
        ],
        [
            'name'           => 'Garage',
            'slug'           => 'garage',
            'category'       => 'commercial',
            'icon'           => '🅿️',
            'sort_order'     => 24,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price'],
        ],
        // ── Commercial Sub-Units (inside Building) ───────────────────
        [
            'name'           => 'Office',
            'slug'           => 'office',
            'category'       => 'commercial',
            'icon'           => '💼',
            'sort_order'     => 30,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','rooms','bathrooms','floors','furnished','unit_number'],
        ],
        [
            'name'           => 'Shop',
            'slug'           => 'shop',
            'category'       => 'commercial',
            'icon'           => '🏪',
            'sort_order'     => 31,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','floors','unit_number'],
        ],
        [
            'name'           => 'Clinic',
            'slug'           => 'clinic',
            'category'       => 'commercial',
            'icon'           => '🏥',
            'sort_order'     => 32,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','rooms','bathrooms','floors','furnished','unit_number'],
        ],
        [
            'name'           => 'Restaurant',
            'slug'           => 'restaurant',
            'category'       => 'commercial',
            'icon'           => '🍽️',
            'sort_order'     => 33,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','rooms','floors','unit_number'],
        ],
        [
            'name'           => 'Salon',
            'slug'           => 'salon',
            'category'       => 'commercial',
            'icon'           => '💇',
            'sort_order'     => 34,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','rooms','floors','unit_number'],
        ],
        [
            'name'           => 'Gym',
            'slug'           => 'gym',
            'category'       => 'commercial',
            'icon'           => '🏋️',
            'sort_order'     => 35,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','rooms','bathrooms','floors','unit_number'],
        ],
        [
            'name'           => 'Storage',
            'slug'           => 'storage',
            'category'       => 'commercial',
            'icon'           => '📦',
            'sort_order'     => 36,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','floors','unit_number'],
        ],
        // ── Land ─────────────────────────────────────────────────────
        [
            'name'           => 'Land',
            'slug'           => 'land',
            'category'       => 'land',
            'icon'           => '🌍',
            'sort_order'     => 40,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','area_number','facing'],
        ],
        [
            'name'           => 'Farm',
            'slug'           => 'farm',
            'category'       => 'land',
            'icon'           => '🌾',
            'sort_order'     => 41,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','area_number'],
        ],
        [
            'name'           => 'Commercial Land',
            'slug'           => 'commercial-land',
            'category'       => 'land',
            'icon'           => '🏗️',
            'sort_order'     => 42,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','area_number','facing'],
        ],
        [
            'name'           => 'Garden',
            'slug'           => 'garden',
            'category'       => 'land',
            'icon'           => '🌳',
            'sort_order'     => 43,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','area_number'],
        ],
    ];

    public function run(): void
    {
        foreach ($this->types as $type) {
            ListingType::updateOrCreate(
                ['slug' => $type['slug']],
                array_merge($type, ['is_active' => true])
            );
        }

        $this->command->info('✅ ListingTypes seeded (' . count($this->types) . ' types)');
    }
}

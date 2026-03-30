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
            'icon'           => 'Home',
            'sort_order'     => 1,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','year_built','balcony'],
        ],
        [
            'name'           => 'Villa',
            'slug'           => 'villa',
            'category'       => 'residential',
            'icon'           => 'Castle',
            'sort_order'     => 2,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','year_built','balcony'],
        ],
        [
            'name'           => 'Chalet',
            'slug'           => 'chalet',
            'category'       => 'residential',
            'icon'           => 'Tent',
            'sort_order'     => 6,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','bedrooms','bathrooms','rooms','furnished','balcony'],
        ],
        // ── Sub-Units (ONLY inside Building) ────────────────────────
        [
            'name'           => 'Apartment',
            'slug'           => 'apartment',
            'category'       => 'residential',
            'icon'           => 'Building2',
            'sort_order'     => 3,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','balcony','unit_number'],
        ],
        [
            'name'           => 'Studio',
            'slug'           => 'studio',
            'category'       => 'residential',
            'icon'           => 'LayoutPanelTop',
            'sort_order'     => 4,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','bathrooms','floors','facing','furnished','balcony','unit_number'],
        ],
        [
            'name'           => 'Penthouse',
            'slug'           => 'penthouse',
            'category'       => 'residential',
            'icon'           => 'Star',
            'sort_order'     => 5,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','bedrooms','bathrooms','rooms','floors','facing','furnished','balcony','unit_number'],
        ],
        // ── Commercial (Main) ────────────────────────────────────────
        [
            'name'           => 'Building',
            'slug'           => 'building',
            'category'       => 'commercial',
            'icon'           => 'Building',
            'sort_order'     => 12,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','floors','year_built'],
        ],
        // ── Commercial Sub-Units (inside Building) ───────────────────
        [
            'name'           => 'Office',
            'slug'           => 'office',
            'category'       => 'commercial',
            'icon'           => 'Briefcase',
            'sort_order'     => 10,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','rooms','bathrooms','floors','furnished','unit_number'],
        ],
        [
            'name'           => 'Shop',
            'slug'           => 'shop',
            'category'       => 'commercial',
            'icon'           => 'ShoppingBag',
            'sort_order'     => 11,
            'is_subunit'     => true,
            'parent_type_slug' => 'building',
            'allowed_fields' => ['area','price','floors','unit_number'],
        ],
        // ── Land ─────────────────────────────────────────────────────
        [
            'name'           => 'Land',
            'slug'           => 'land',
            'category'       => 'land',
            'icon'           => 'Map',
            'sort_order'     => 20,
            'is_subunit'     => false,
            'allowed_fields' => ['area','price','area_number','facing'],
        ],
        [
            'name'           => 'Farm',
            'slug'           => 'farm',
            'category'       => 'land',
            'icon'           => 'Tractor',
            'sort_order'     => 21,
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

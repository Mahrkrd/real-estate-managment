<?php

namespace Database\Factories;

use App\Models\Listing;
use App\Models\Admin;
use Illuminate\Database\Eloquent\Factories\Factory;

class ListingFactory extends Factory
{
    protected $model = Listing::class;

    public function definition(): array
    {
        return [
            'admin_id' => Admin::factory(),
            'title' => $this->faker->sentence(3),
            'description' => $this->faker->paragraph(),
            'price' => $this->faker->randomFloat(2, 50000, 5000000),
            'area' => $this->faker->randomFloat(2, 50, 500),
            'city' => $this->faker->city(),
            'country' => 'Saudi Arabia',
            'type' => $this->faker->randomElement(['House', 'Apartment', 'Villa', 'Land']),
            'status' => $this->faker->randomElement(['Sale', 'Rent']),
            'rooms' => $this->faker->numberBetween(1, 10),
            'bedrooms' => $this->faker->numberBetween(1, 6),
            'bathrooms' => $this->faker->numberBetween(1, 4),
            'listing_status' => 'available',
            'owner_name' => $this->faker->name(),
            'owner_phone' => $this->faker->phoneNumber(),
        ];
    }
}

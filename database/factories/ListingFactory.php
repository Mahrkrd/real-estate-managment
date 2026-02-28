<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Listing>
 */
class ListingFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'admin_id' => \App\Models\Admin::factory(),
            'title' => $this->faker->words(3, true),
            'description' => $this->faker->paragraph(),
            'price' => $this->faker->randomFloat(2, 50000, 1000000),
            'area' => $this->faker->randomFloat(2, 50, 500),
            'city' => $this->faker->city(),
            'type' => $this->faker->randomElement(['House', 'Apartment', 'Land', 'Commercial']),
            'status' => $this->faker->randomElement(['Sale', 'Rent']),
            'rooms' => $this->faker->numberBetween(1, 10),
            'bedrooms' => $this->faker->numberBetween(1, 5),
            'bathrooms' => $this->faker->numberBetween(1, 4),
            'floors' => $this->faker->numberBetween(1, 3),
            'year_built' => $this->faker->year(),
            'facing' => $this->faker->randomElement(['North', 'South', 'East', 'West']),
            'area_number' => $this->faker->numberBetween(1, 100),
            'owner_name' => $this->faker->name(),
            'owner_phone' => $this->faker->phoneNumber(),
            'lat' => $this->faker->latitude(),
            'lng' => $this->faker->longitude(),
            'images' => [],
            'listing_status' => 'available'
        ];
    }
}

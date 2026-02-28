<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\LandContract>
 */
class LandContractFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'contract_id' => \App\Models\Contract::factory(),
            'land_number' => $this->faker->numberBetween(1, 1000),
            'block_number' => $this->faker->numberBetween(1, 100),
            'land_area' => $this->faker->randomFloat(2, 100, 5000),
            'land_type' => $this->faker->randomElement(['Agricultural', 'Residential', 'Industrial']),
            'other_details' => $this->faker->sentence(),
        ];
    }
}

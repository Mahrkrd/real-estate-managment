<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Contract>
 */
class ContractFactory extends Factory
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
            'client_id' => \App\Models\Client::factory(),
            'listing_id' => \App\Models\Listing::factory(),
            'contract_number' => 'CNT-' . $this->faker->unique()->numberBetween(10000, 99999),
            'contract_date' => $this->faker->date(),
            'sale_price' => $this->faker->randomFloat(2, 50000, 1000000),
            'status' => 'completed',
            'contract_type' => $this->faker->randomElement(['standard', 'land', 'finance']),
            'seller_name' => $this->faker->name(),
            'seller_phone' => $this->faker->phoneNumber(),
            'buyer_name' => $this->faker->name(),
            'buyer_phone' => $this->faker->phoneNumber(),
        ];
    }
}

<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\FinanceContract>
 */
class FinanceContractFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $totalPrice = $this->faker->randomFloat(2, 50000, 1000000);
        $downPayment = $totalPrice * 0.2;
        $remainingBalance = $totalPrice - $downPayment;
        $installmentCount = $this->faker->numberBetween(12, 60);

        return [
            'contract_id' => \App\Models\Contract::factory(),
            'total_price' => $totalPrice,
            'down_payment' => $downPayment,
            'remaining_balance' => $remainingBalance,
            'installment_count' => $installmentCount,
            'installment_amount' => $remainingBalance / $installmentCount,
            'payment_frequency' => 'monthly',
            'payment_schedule' => [],
        ];
    }
}

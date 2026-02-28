<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Admin>
 */
class AdminFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'admin_number' => 'ADM-' . $this->faker->unique()->numberBetween(1000, 9999),
            'name' => $this->faker->name(),
            'email' => $this->faker->unique()->safeEmail(),
            'password' => static::$password ??= \Illuminate\Support\Facades\Hash::make('password'),
            'role' => $this->faker->randomElement(['admin', 'super_admin']),
            'status' => 'active',
            'system_language' => $this->faker->randomElement(['en', 'ar', 'ku']),
            'contract_language' => $this->faker->randomElement(['en', 'ar', 'ku']),
            'permissions' => [
                'pages' => ['dashboard' => true, 'listings' => true, 'clients' => true, 'contracts' => true],
                'actions' => ['create' => true, 'edit' => true, 'delete' => false]
            ],
        ];
    }
}

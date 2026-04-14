<?php

use App\Models\Admin;
use App\Models\Listing;
use App\Models\Owner;
use App\Models\Contract;
use App\Models\Building;
use App\Models\Project;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

/**
 * Helper: create an authenticated admin and return it.
 */
function createAuthenticatedAdmin(array $attributes = []): Admin
{
    $admin = Admin::factory()->create(array_merge([
        'role' => 'admin',
        'status' => 'active',
    ], $attributes));

    return $admin;
}

/**
 * Helper: act as the given admin (with Sanctum token).
 */
function actingAsAdmin(Admin $admin): \Illuminate\Testing\PendingCommand|\Tests\TestCase
{
    return test()->actingAs($admin, 'sanctum');
}

// ─── Health Check ──────────────────────────────
test('health endpoint is accessible without auth', function () {
    $response = $this->getJson('/api/health');

    $response->assertStatus(200)
             ->assertJsonStructure(['status', 'message', 'checks']);
});

// ─── Auth ──────────────────────────────────────
test('unauthenticated requests return 401', function () {
    $this->getJson('/api/me')->assertStatus(401);
    $this->getJson('/api/listings')->assertStatus(401);
    $this->getJson('/api/contracts')->assertStatus(401);
});

test('login with invalid credentials returns 422', function () {
    $this->postJson('/api/login', [
        'email' => 'nonexistent@test.com',
        'password' => 'wrongpassword',
    ])->assertStatus(422);
});

test('login with valid credentials returns token', function () {
    $admin = Admin::factory()->create([
        'email' => 'test@admin.com',
        'password' => bcrypt('password123'),
        'status' => 'active',
    ]);

    $response = $this->postJson('/api/login', [
        'email' => 'test@admin.com',
        'password' => 'password123',
    ]);

    $response->assertStatus(200)
             ->assertJsonStructure(['token']);
});

// ─── Listings API ──────────────────────────────
test('authenticated admin can list their listings', function () {
    $admin = createAuthenticatedAdmin();

    $response = actingAsAdmin($admin)->getJson('/api/listings');

    $response->assertStatus(200)
             ->assertJsonStructure(['data', 'total', 'per_page', 'current_page', 'last_page']);
});

test('listing index returns proper pagination structure', function () {
    $admin = createAuthenticatedAdmin();
    Listing::factory()->count(3)->create(['admin_id' => $admin->id]);

    $response = actingAsAdmin($admin)->getJson('/api/listings?per_page=2');

    $response->assertStatus(200)
             ->assertJsonStructure([
                 'data',
                 'total',
                 'per_page',
                 'current_page',
                 'last_page',
             ]);
});

test('admin can create a listing', function () {
    $admin = createAuthenticatedAdmin();

    $response = actingAsAdmin($admin)->postJson('/api/listings', [
        'title' => 'Test Listing',
        'price' => 100000,
        'area' => 150,
        'type' => 'House',
        'status' => 'Sale',
        'city' => 'Riyadh',
        'owner_name' => 'Test Owner',
        'owner_phone' => '0500000000',
    ]);

    $response->assertStatus(201);
    expect(Listing::where('admin_id', $admin->id)->count())->toBeGreaterThanOrEqual(1);
});

test('admin cannot see other admin listings', function () {
    $admin1 = createAuthenticatedAdmin();
    $admin2 = createAuthenticatedAdmin();

    Listing::factory()->create(['admin_id' => $admin1->id, 'title' => 'Admin1 Listing']);
    Listing::factory()->create(['admin_id' => $admin2->id, 'title' => 'Admin2 Listing']);

    $response = actingAsAdmin($admin1)->getJson('/api/listings');

    $response->assertStatus(200);
    $data = $response->json('data');
    foreach ($data as $listing) {
        expect($listing['admin_id'])->toBe($admin1->id);
    }
});

test('super admin can see all listings', function () {
    $superAdmin = createAuthenticatedAdmin(['role' => 'super_admin']);
    $admin = createAuthenticatedAdmin();

    Listing::factory()->create(['admin_id' => $admin->id]);

    $response = actingAsAdmin($superAdmin)->getJson('/api/listings');

    $response->assertStatus(200);
});

test('super admin cannot create listings (read-only)', function () {
    $superAdmin = createAuthenticatedAdmin(['role' => 'super_admin']);

    $response = actingAsAdmin($superAdmin)->postJson('/api/listings', [
        'title' => 'Test',
        'price' => 100000,
    ]);

    $response->assertStatus(403);
});

// ─── Contracts API ─────────────────────────────
test('authenticated admin can list contracts', function () {
    $admin = createAuthenticatedAdmin();

    $response = actingAsAdmin($admin)->getJson('/api/contracts');

    $response->assertStatus(200)
             ->assertJsonStructure(['data', 'total']);
});

test('contract summary endpoint works', function () {
    $admin = createAuthenticatedAdmin();

    $response = actingAsAdmin($admin)->getJson('/api/contracts/summary');

    $response->assertStatus(200);
});

test('contract next-number endpoint works', function () {
    $admin = createAuthenticatedAdmin();

    $response = actingAsAdmin($admin)->getJson('/api/contracts/next-number');

    $response->assertStatus(200);
});

test('admin can create a contract', function () {
    $admin = createAuthenticatedAdmin();
    $listing = Listing::factory()->create(['admin_id' => $admin->id, 'status' => 'Sale']);

    $response = actingAsAdmin($admin)->postJson('/api/contracts', [
        'listing_id' => $listing->id,
        'contract_date' => '2026-01-15',
        'sale_price' => 500000,
        'seller_name' => 'Seller Test',
        'buyer_name' => 'Buyer Test',
        'contract_type' => 'standard',
    ]);

    $response->assertStatus(201);
});

test('super admin cannot create contracts (read-only)', function () {
    $superAdmin = createAuthenticatedAdmin(['role' => 'super_admin']);

    $response = actingAsAdmin($superAdmin)->postJson('/api/contracts', [
        'contract_date' => '2026-01-15',
        'sale_price' => 500000,
        'contract_type' => 'standard',
    ]);

    $response->assertStatus(403);
});

// ─── Owners API ────────────────────────────────
test('authenticated admin can list owners', function () {
    $admin = createAuthenticatedAdmin();

    $response = actingAsAdmin($admin)->getJson('/api/owners');

    $response->assertStatus(200);
});

test('admin can create an owner', function () {
    $admin = createAuthenticatedAdmin();

    $response = actingAsAdmin($admin)->postJson('/api/owners', [
        'name' => 'Test Owner',
        'phone' => '0501234567',
    ]);

    $response->assertStatus(201);
});

test('super admin cannot create owners (read-only)', function () {
    $superAdmin = createAuthenticatedAdmin(['role' => 'super_admin']);

    $response = actingAsAdmin($superAdmin)->postJson('/api/owners', [
        'name' => 'Test Owner',
        'phone' => '0501234567',
    ]);

    $response->assertStatus(403);
});

// ─── Buildings API ─────────────────────────────
test('authenticated admin can list buildings', function () {
    $admin = createAuthenticatedAdmin();

    $response = actingAsAdmin($admin)->getJson('/api/buildings');

    $response->assertStatus(200);
});

// ─── Projects API ──────────────────────────────
test('authenticated admin can list projects', function () {
    $admin = createAuthenticatedAdmin();

    $response = actingAsAdmin($admin)->getJson('/api/projects');

    $response->assertStatus(200);
});

// ─── Favorites API ─────────────────────────────
test('authenticated admin can list favorites', function () {
    $admin = createAuthenticatedAdmin();

    $response = actingAsAdmin($admin)->getJson('/api/favorites');

    $response->assertStatus(200);
});

// ─── Permission Checks ────────────────────────
test('regular admin cannot access admin management', function () {
    $admin = createAuthenticatedAdmin(['role' => 'admin']);

    $response = actingAsAdmin($admin)->getJson('/api/admins');

    $response->assertStatus(403);
});

test('super admin can access admin management', function () {
    $superAdmin = createAuthenticatedAdmin(['role' => 'super_admin']);

    $response = actingAsAdmin($superAdmin)->getJson('/api/admins');

    $response->assertStatus(200);
});

// ─── Listing Types API ─────────────────────────
test('authenticated user can list listing types', function () {
    $admin = createAuthenticatedAdmin();

    $response = actingAsAdmin($admin)->getJson('/api/listing-types');

    $response->assertStatus(200);
});

test('regular admin cannot create listing types', function () {
    $admin = createAuthenticatedAdmin(['role' => 'admin']);

    $response = actingAsAdmin($admin)->postJson('/api/listing-types', [
        'name' => 'Test Type',
        'slug' => 'test-type',
        'category' => 'residential',
    ]);

    // returns 403 because only super_admin has role:super_admin middleware
    $response->assertStatus(403);
});

// ─── Map API ───────────────────────────────────
test('map listings endpoint works', function () {
    $admin = createAuthenticatedAdmin();

    $response = actingAsAdmin($admin)->getJson('/api/map/listings');

    $response->assertStatus(200);
});

// ─── Languages API ─────────────────────────────
test('authenticated user can list languages', function () {
    $admin = createAuthenticatedAdmin();

    $response = actingAsAdmin($admin)->getJson('/api/languages');

    $response->assertStatus(200);
});

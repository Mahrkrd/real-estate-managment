import { test, expect } from '@playwright/test';

/**
 * E2E: Create listing flow
 *
 * Tests that an authenticated admin can create a listing.
 * The listing form is accessed via the /map page (Add Property button navigates there).
 * This test uses the API directly to create and verify, since the map interaction
 * involves Leaflet clicks that are impractical for lightweight E2E.
 */

test.describe('Create Listing', () => {
  let authToken;

  test.beforeEach(async ({ request }) => {
    // Authenticate via API to get a token
    const loginResponse = await request.post('/api/login', {
      data: {
        email: 'admin@admin.com',
        password: 'password',
      },
    });
    expect(loginResponse.ok()).toBeTruthy();
    const body = await loginResponse.json();
    authToken = body.token;
  });

  test('admin can create a listing via API', async ({ request }) => {
    const response = await request.post('/api/listings', {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {
        title: 'E2E Test Listing',
        price: 250000,
        type: 'House',
        status: 'Sale',
        city: 'Riyadh',
      },
    });

    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.data || body).toHaveProperty('id');
  });

  test('newly created listing appears in listings page', async ({ page, request }) => {
    // Create listing via API
    const createResponse = await request.post('/api/listings', {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {
        title: 'E2E Visible Listing',
        price: 180000,
        type: 'Villa',
        status: 'Sale',
        city: 'Jeddah',
      },
    });
    expect(createResponse.status()).toBe(201);

    // Login via UI and navigate to listings
    await page.goto('/login');
    await page.fill('#email', 'admin@admin.com');
    await page.fill('#password', 'password');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });

    await page.goto('/listings');
    await page.waitForLoadState('networkidle');

    // The listing title should appear on the page
    await expect(page.locator('text=E2E Visible Listing')).toBeVisible({ timeout: 10000 });
  });
});

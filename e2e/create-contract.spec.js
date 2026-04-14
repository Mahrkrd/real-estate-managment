import { test, expect } from '@playwright/test';

/**
 * E2E: Create contract flow
 *
 * Tests the contract creation via API (the sale contract form is a complex
 * multi-section page — API-level testing ensures the backend contract path works).
 */

test.describe('Create Contract', () => {
  let authToken;
  let listingId;

  test.beforeAll(async ({ request }) => {
    // Authenticate
    const loginResponse = await request.post('/api/login', {
      data: {
        email: 'admin@admin.com',
        password: 'password',
      },
    });
    expect(loginResponse.ok()).toBeTruthy();
    const body = await loginResponse.json();
    authToken = body.token;

    // Create a listing to attach the contract to
    const listingResponse = await request.post('/api/listings', {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {
        title: 'E2E Contract Listing',
        price: 500000,
        type: 'House',
        status: 'Sale',
        city: 'Riyadh',
      },
    });
    expect(listingResponse.status()).toBe(201);
    const listingBody = await listingResponse.json();
    listingId = (listingBody.data || listingBody).id;
  });

  test('admin can create a contract via API', async ({ request }) => {
    const response = await request.post('/api/contracts', {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {
        listing_id: listingId,
        contract_date: '2026-04-14',
        sale_price: 500000,
        seller_name: 'E2E Seller',
        buyer_name: 'E2E Buyer',
        contract_type: 'standard',
      },
    });

    expect(response.status()).toBe(201);
    const body = await response.json();
    const contract = body.data || body;
    expect(contract).toHaveProperty('id');
    expect(contract.listing_id || contract.listing?.id).toBeTruthy();
  });

  test('contract appears in contracts list', async ({ request }) => {
    const response = await request.get('/api/contracts', {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    const contracts = body.data || [];
    expect(contracts.length).toBeGreaterThanOrEqual(1);
  });
});

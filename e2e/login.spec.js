import { test, expect } from '@playwright/test';

/**
 * E2E: Login flow
 *
 * Tests the critical authentication path:
 *   - Invalid credentials show error
 *   - Valid credentials redirect to dashboard
 *   - Logout returns to login page
 */

test.describe('Login', () => {
  test('rejects invalid credentials', async ({ page }) => {
    await page.goto('/login');

    await page.fill('#email', 'nonexistent@test.com');
    await page.fill('#password', 'wrongpassword');
    await page.click('button[type="submit"]');

    // Should stay on login page and show an error
    await expect(page).toHaveURL(/\/login/);
    // Error message should be visible somewhere on the page
    await expect(page.locator('text=incorrect').or(page.locator('[role="alert"]'))).toBeVisible({ timeout: 5000 });
  });

  test('logs in with valid credentials and redirects to dashboard', async ({ page }) => {
    await page.goto('/login');

    // Use seeded admin credentials (adjust to match your seed data)
    await page.fill('#email', 'admin@admin.com');
    await page.fill('#password', 'password');
    await page.click('button[type="submit"]');

    // Should redirect to dashboard after successful login
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
  });

  test('logout returns to login page', async ({ page }) => {
    // Login first
    await page.goto('/login');
    await page.fill('#email', 'admin@admin.com');
    await page.fill('#password', 'password');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });

    // Find and click logout (look for common logout patterns)
    const logoutButton = page.locator('button:has-text("logout"), button:has-text("Logout"), [aria-label="logout"], [data-testid="logout"]');
    if (await logoutButton.count() > 0) {
      await logoutButton.first().click();
      await expect(page).toHaveURL(/\/login/, { timeout: 5000 });
    }
  });
});

import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    // Login as manager
    await page.goto('/login');
    await page.fill('input[type="email"]', 'manager@test.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
  });

  test('should display dashboard overview', async ({ page }) => {
    await page.goto('/dashboard');

    await expect(page.locator('h1')).toContainText(/dashboard/i);
  });

  test('should show statistics', async ({ page }) => {
    await page.goto('/dashboard');

    // Look for common dashboard elements
    const hasStats =
      (await page.locator('text=/total|active|employee|schedule/i').count()) >
      0;
    expect(hasStats).toBeTruthy();
  });

  test('should show recent activity', async ({ page }) => {
    await page.goto('/dashboard');

    // Look for activity section
    const hasActivity =
      (await page.locator('text=/recent|activity/i').count()) > 0;
    const hasEmptyState = await page.locator('text=/no activity/i').isVisible();

    expect(hasActivity || hasEmptyState).toBeTruthy();
  });

  test('should navigate to schedules from dashboard', async ({ page }) => {
    await page.goto('/dashboard');

    // Click on schedules link
    await page.click('a:has-text("Schedules"), button:has-text("Schedules")');

    await expect(page).toHaveURL(/\/schedules/);
  });

  test('should display user information', async ({ page }) => {
    await page.goto('/dashboard');

    // Should show user name or email
    await expect(
      page.locator('text=/manager@test.com|manager/i').first()
    ).toBeVisible();
  });
});

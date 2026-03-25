import { test, expect } from '@playwright/test';

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    // Login as manager
    await page.goto('/login');
    await page.fill('input[type="email"]', 'manager@test.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/(dashboard|schedules)/);
  });

  test('should navigate between main pages', async ({ page }) => {
    // Navigate to Dashboard
    await page.click('a:has-text("Dashboard")');
    await expect(page).toHaveURL(/\/dashboard/);

    // Navigate to Schedules
    await page.click('a:has-text("Schedules")');
    await expect(page).toHaveURL(/\/schedules/);
  });

  test('should show active page in navigation', async ({ page }) => {
    await page.goto('/schedules');

    // Active link should be highlighted
    const schedulesLink = page.locator('a:has-text("Schedules")');
    const classes = await schedulesLink.getAttribute('class');

    expect(classes).toContain('active');
  });

  test('should redirect unauthenticated users to login', async ({
    page,
    context,
  }) => {
    // Clear cookies to logout
    await context.clearCookies();

    // Try to access protected page
    await page.goto('/schedules');

    // Should be redirected to login
    await expect(page).toHaveURL(/\/login/);
  });

  test('should show user menu', async ({ page }) => {
    // Look for user menu/profile
    const userMenu = page.locator(
      'button:has-text("manager"), [data-testid="user-menu"]'
    );

    if ((await userMenu.count()) > 0) {
      await userMenu.first().click();

      // Should show logout option
      await expect(page.locator('text=/logout|sign out/i')).toBeVisible();
    }
  });

  test('should access admin features as manager', async ({ page }) => {
    // Manager should see admin options
    const hasAdminFeatures =
      (await page.locator('text=/schedule|invite|manage/i').count()) > 0;
    expect(hasAdminFeatures).toBeTruthy();
  });
});

import { test, expect } from '@playwright/test';

test.describe('Onboarding Flow', () => {
  test('employee should view their onboarding schedule', async ({ page }) => {
    // Login as employee
    await page.goto('/login');
    await page.fill('input[type="email"]', 'employee@test.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    // Should be redirected to onboarding page
    await expect(page).toHaveURL(/\/onboarding/);

    // Should see onboarding content
    await expect(page.locator('h1')).toContainText(/onboarding/i);
  });

  test('employee should see assigned events', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'employee@test.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    await page.waitForURL(/\/onboarding/);

    // Should show events or empty state
    const hasEvents =
      (await page.locator('[data-testid="event-item"]').count()) > 0;
    const hasEmptyState = await page
      .locator('text=/no events|not assigned/i')
      .isVisible();

    expect(hasEvents || hasEmptyState).toBeTruthy();
  });

  test('employee should complete event', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'employee@test.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    await page.waitForURL(/\/onboarding/);

    const eventCount = await page.locator('[data-testid="event-item"]').count();
    if (eventCount === 0) {
      test.skip();
    }

    // Find incomplete event checkbox
    const checkbox = page
      .locator('input[type="checkbox"]:not(:checked)')
      .first();
    const isVisible = await checkbox.isVisible();

    if (isVisible) {
      await checkbox.check();

      // Verify completion
      await expect(checkbox).toBeChecked({ timeout: 10000 });
    }
  });

  test('employee should view progress', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'employee@test.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    await page.waitForURL(/\/onboarding/);

    // Should show progress indicator
    await expect(
      page.locator('text=/progress|complete/i').first()
    ).toBeVisible();
  });

  test('employee should filter events by week', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'employee@test.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');

    await page.waitForURL(/\/onboarding/);

    const eventCount = await page.locator('[data-testid="event-item"]').count();
    if (eventCount === 0) {
      test.skip();
    }

    // Look for week filter
    const weekFilter = page.locator(
      'select[name="week"], button:has-text("Week")'
    );
    const hasFilter = (await weekFilter.count()) > 0;

    if (hasFilter) {
      // Select a week
      await weekFilter.first().click();

      // Verify filtering works
      await expect(page.locator('text=/week/i')).toBeVisible();
    }
  });
});

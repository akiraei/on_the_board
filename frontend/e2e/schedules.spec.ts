import { test, expect } from '@playwright/test';

test.describe('Schedule Management', () => {
  test.beforeEach(async ({ page }) => {
    // Login as manager
    await page.goto('/login');
    await page.fill('input[type="email"]', 'manager@test.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/(dashboard|schedules)/);

    // Navigate to schedules page
    await page.goto('/schedules');
  });

  test('should display schedules list', async ({ page }) => {
    await expect(page.locator('h1')).toContainText(/schedule/i);

    // Should have at least one schedule or empty state
    const hasSchedules =
      (await page.locator('[data-testid="schedule-item"]').count()) > 0;
    const hasEmptyState = await page
      .locator('text=/no schedules/i')
      .isVisible();

    expect(hasSchedules || hasEmptyState).toBeTruthy();
  });

  test('should create new schedule', async ({ page }) => {
    // Click create button
    await page.click(
      'button:has-text("Create Schedule"), button:has-text("New Schedule")'
    );

    // Fill form
    await page.fill('input[name="name"]', 'E2E Test Schedule');
    await page.fill('textarea[name="description"]', 'Created by E2E test');
    await page.fill('input[name="duration_weeks"]', '4');

    // Submit
    await page.click(
      'button[type="submit"]:has-text("Create"), button:has-text("Save")'
    );

    // Verify creation
    await expect(page.locator('text=E2E Test Schedule')).toBeVisible({
      timeout: 10000,
    });
  });

  test('should edit existing schedule', async ({ page }) => {
    // Wait for schedules to load
    await page.waitForSelector(
      '[data-testid="schedule-item"], text=/no schedules/i'
    );

    // Check if there are schedules
    const scheduleCount = await page
      .locator('[data-testid="schedule-item"]')
      .count();
    if (scheduleCount === 0) {
      test.skip();
    }

    // Click edit button
    await page.locator('button:has-text("Edit")').first().click();

    // Modify name
    const nameInput = page.locator('input[name="name"]');
    await nameInput.clear();
    await nameInput.fill('Updated Schedule Name');

    // Save
    await page.click('button:has-text("Save"), button[type="submit"]');

    // Verify update
    await expect(page.locator('text=Updated Schedule Name')).toBeVisible({
      timeout: 10000,
    });
  });

  test('should delete schedule', async ({ page }) => {
    // Wait for schedules to load
    await page.waitForSelector(
      '[data-testid="schedule-item"], text=/no schedules/i'
    );

    const scheduleCount = await page
      .locator('[data-testid="schedule-item"]')
      .count();
    if (scheduleCount === 0) {
      test.skip();
    }

    // Get schedule name before deletion
    const scheduleName = await page
      .locator(
        '[data-testid="schedule-item"] h3, [data-testid="schedule-item"] h2'
      )
      .first()
      .textContent();

    // Handle confirmation dialog
    page.on('dialog', (dialog) => dialog.accept());

    // Click delete button
    await page.locator('button:has-text("Delete")').first().click();

    // Verify deletion
    if (scheduleName) {
      await expect(page.locator(`text=${scheduleName}`)).not.toBeVisible({
        timeout: 10000,
      });
    }
  });

  test('should toggle schedule active status', async ({ page }) => {
    await page.waitForSelector(
      '[data-testid="schedule-item"], text=/no schedules/i'
    );

    const scheduleCount = await page
      .locator('[data-testid="schedule-item"]')
      .count();
    if (scheduleCount === 0) {
      test.skip();
    }

    // Find active/inactive toggle
    const toggleButton = page
      .locator('button:has-text("Activate"), button:has-text("Deactivate")')
      .first();
    const buttonText = await toggleButton.textContent();

    await toggleButton.click();

    // Verify status changed
    if (buttonText?.includes('Deactivate')) {
      await expect(page.locator('text=Inactive').first()).toBeVisible({
        timeout: 10000,
      });
    } else {
      await expect(page.locator('text=Active').first()).toBeVisible({
        timeout: 10000,
      });
    }
  });

  test('should search schedules', async ({ page }) => {
    await page.waitForSelector(
      '[data-testid="schedule-item"], text=/no schedules/i'
    );

    const scheduleCount = await page
      .locator('[data-testid="schedule-item"]')
      .count();
    if (scheduleCount === 0) {
      test.skip();
    }

    // Get first schedule name
    const firstScheduleName = await page
      .locator(
        '[data-testid="schedule-item"] h3, [data-testid="schedule-item"] h2'
      )
      .first()
      .textContent();

    if (firstScheduleName) {
      // Search
      const searchInput = page.locator(
        'input[placeholder*="Search"], input[type="search"]'
      );
      await searchInput.fill(firstScheduleName.substring(0, 5));

      // Verify filtered results
      await expect(page.locator(`text=${firstScheduleName}`)).toBeVisible();
    }
  });

  test('should open manage events modal', async ({ page }) => {
    await page.waitForSelector(
      '[data-testid="schedule-item"], text=/no schedules/i'
    );

    const scheduleCount = await page
      .locator('[data-testid="schedule-item"]')
      .count();
    if (scheduleCount === 0) {
      test.skip();
    }

    // Click manage events
    await page
      .locator('button:has-text("Manage Events"), button:has-text("Events")')
      .first()
      .click();

    // Verify modal opened
    await expect(page.locator('text=/event/i').first()).toBeVisible({
      timeout: 5000,
    });
  });
});

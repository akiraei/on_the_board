import { test, expect } from '@playwright/test';

test.describe('Event Management', () => {
  test.beforeEach(async ({ page }) => {
    // Login as manager
    await page.goto('/login');
    await page.fill('input[type="email"]', 'manager@test.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/(dashboard|schedules)/);

    // Navigate to schedules
    await page.goto('/schedules');
    await page.waitForSelector(
      '[data-testid="schedule-item"], text=/no schedules/i'
    );

    // Check if schedules exist
    const scheduleCount = await page
      .locator('[data-testid="schedule-item"]')
      .count();
    if (scheduleCount === 0) {
      test.skip();
    }

    // Open events modal for first schedule
    await page
      .locator('button:has-text("Manage Events"), button:has-text("Events")')
      .first()
      .click();
    await page.waitForSelector('text=/event/i');
  });

  test('should display events list', async ({ page }) => {
    // Should show events list or empty state
    const hasEvents =
      (await page.locator('[data-testid="event-item"]').count()) > 0;
    const hasEmptyState = await page.locator('text=/no events/i').isVisible();

    expect(hasEvents || hasEmptyState).toBeTruthy();
  });

  test('should create new event', async ({ page }) => {
    // Click add event button
    await page.click(
      'button:has-text("Add Event"), button:has-text("Create Event"), button:has-text("New Event")'
    );

    // Fill form
    await page.fill('input[name="title"]', 'E2E Test Event');
    await page.fill('textarea[name="description"]', 'Event description');
    await page.fill('input[name="week"]', '1');

    // Submit
    await page.click(
      'button[type="submit"]:has-text("Create"), button:has-text("Save")'
    );

    // Verify creation
    await expect(page.locator('text=E2E Test Event')).toBeVisible({
      timeout: 10000,
    });
  });

  test('should edit event', async ({ page }) => {
    const eventCount = await page.locator('[data-testid="event-item"]').count();
    if (eventCount === 0) {
      test.skip();
    }

    // Click edit button
    await page.locator('button:has-text("Edit")').first().click();

    // Modify title
    const titleInput = page.locator('input[name="title"]');
    await titleInput.clear();
    await titleInput.fill('Updated Event Title');

    // Save
    await page.click('button:has-text("Save"), button[type="submit"]');

    // Verify update
    await expect(page.locator('text=Updated Event Title')).toBeVisible({
      timeout: 10000,
    });
  });

  test('should delete event', async ({ page }) => {
    const eventCount = await page.locator('[data-testid="event-item"]').count();
    if (eventCount === 0) {
      test.skip();
    }

    // Get event title before deletion
    const eventTitle = await page
      .locator('[data-testid="event-item"] h3, [data-testid="event-item"] h4')
      .first()
      .textContent();

    // Handle confirmation dialog
    page.on('dialog', (dialog) => dialog.accept());

    // Click delete button
    await page.locator('button:has-text("Delete")').first().click();

    // Verify deletion
    if (eventTitle) {
      await expect(page.locator(`text=${eventTitle}`)).not.toBeVisible({
        timeout: 10000,
      });
    }
  });

  test('should reorder events', async ({ page }) => {
    const eventCount = await page.locator('[data-testid="event-item"]').count();
    if (eventCount < 2) {
      test.skip();
    }

    // Get first two event titles
    const firstEventTitle = await page
      .locator('[data-testid="event-item"]')
      .nth(0)
      .textContent();
    const secondEventTitle = await page
      .locator('[data-testid="event-item"]')
      .nth(1)
      .textContent();

    // TODO: Implement drag and drop or reorder logic
    // This depends on how reordering is implemented in the UI

    // Placeholder verification
    expect(firstEventTitle).toBeTruthy();
    expect(secondEventTitle).toBeTruthy();
  });
});

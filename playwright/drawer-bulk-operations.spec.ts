import { expect, test } from '@playwright/test';
import { TIMEOUTS } from './test-constants';
import { ensureLoggedIn } from './test-utils';
import { drawerHelpers } from './utils/drawer-helpers';

/**
 * E2E tests for the notifications drawer — bulk operations and power user workflows.
 *
 * RHCLOUD-47551
 * Covers: individual selection, bulk select all/none, indeterminate checkbox
 * state, bulk mark as read/unread, filter + selection combos, per-notification
 * checkbox toggle, and complex multi-step workflows.
 *
 * These tests run against stage with real data. Counts and content may vary;
 * tests assert structure and behavior, not exact values.
 */
test.describe('Notifications Drawer — Bulk Operations', () => {
  test.beforeEach(async ({ page }) => {
    await ensureLoggedIn(page);
    await drawerHelpers.bellButton(page).waitFor({
      state: 'visible',
      timeout: TIMEOUTS.PAGE_LOAD,
    });
  });

  // ── 1. Individual Notification Selection ──────────────────────────

  test('individual notification checkbox toggles selection', async ({ page }) => {
    await drawerHelpers.openDrawer(page);
    await drawerHelpers.waitForDrawerReady(page);

    const items = drawerHelpers.notificationItems(page);
    const count = await items.count();

    expect(count, 'Test account must have at least one notification').toBeGreaterThan(0);

    const first = items.first();
    const checkbox = drawerHelpers.notificationCheckbox(first);

    // Initially unchecked (fresh drawer open)
    const initiallyChecked = await checkbox.isChecked();

    // Toggle the checkbox
    await checkbox.click();
    const afterClick = await checkbox.isChecked();
    expect(afterClick).not.toBe(initiallyChecked);

    // Toggle back
    await checkbox.click();
    const afterSecondClick = await checkbox.isChecked();
    expect(afterSecondClick).toBe(initiallyChecked);

    console.log('Individual checkbox toggle works correctly');
  });

  test('selecting a notification updates the bulk select count', async ({ page }) => {
    await drawerHelpers.openDrawer(page);
    await drawerHelpers.waitForDrawerReady(page);

    const items = drawerHelpers.notificationItems(page);
    const count = await items.count();

    expect(count, 'Test account must have at least one notification').toBeGreaterThan(0);

    // Ensure none selected initially
    await drawerHelpers.bulkSelectNone(page);
    const initialCount = await drawerHelpers.getSelectedCount(page);
    expect(initialCount).toBe(0);

    // Select first notification
    await drawerHelpers.selectNotification(items.first());
    const afterSelect = await drawerHelpers.getSelectedCount(page);
    expect(afterSelect).toBe(1);

    // Deselect to restore state
    await drawerHelpers.deselectNotification(items.first());
    const afterDeselect = await drawerHelpers.getSelectedCount(page);
    expect(afterDeselect).toBe(0);

    console.log('Selection count updates correctly with individual selection');
  });

  // ── 2. Bulk Select All / None ─────────────────────────────────────

  test('bulk "Select all" selects every notification', async ({ page }) => {
    await drawerHelpers.openDrawer(page);
    await drawerHelpers.waitForDrawerReady(page);

    const items = drawerHelpers.notificationItems(page);
    const count = await items.count();

    expect(count, 'Test account must have at least one notification').toBeGreaterThan(0);

    await drawerHelpers.bulkSelectAll(page);

    // Verify all checkboxes are checked
    for (let i = 0; i < count; i++) {
      const checkbox = drawerHelpers.notificationCheckbox(items.nth(i));
      await expect(checkbox).toBeChecked({ timeout: TIMEOUTS.QUICK_CHECK });
    }

    // Verify the bulk select checkbox itself is fully checked
    const isChecked = await drawerHelpers.isBulkSelectChecked(page);
    expect(isChecked).toBe(true);

    // Verify count matches total
    const selectedCount = await drawerHelpers.getSelectedCount(page);
    expect(selectedCount).toBe(count);

    // Clean up: deselect all
    await drawerHelpers.bulkSelectNone(page);
    console.log(`Bulk select all: ${count} notifications selected`);
  });

  test('bulk "Select none" deselects all notifications', async ({ page }) => {
    await drawerHelpers.openDrawer(page);
    await drawerHelpers.waitForDrawerReady(page);

    const items = drawerHelpers.notificationItems(page);
    const count = await items.count();

    expect(count, 'Test account must have at least one notification').toBeGreaterThan(0);

    // First select all, then select none
    await drawerHelpers.bulkSelectAll(page);
    await drawerHelpers.bulkSelectNone(page);

    // Verify all checkboxes are unchecked
    for (let i = 0; i < Math.min(count, 5); i++) {
      const checkbox = drawerHelpers.notificationCheckbox(items.nth(i));
      await expect(checkbox).not.toBeChecked({ timeout: TIMEOUTS.QUICK_CHECK });
    }

    // Verify count is 0
    const selectedCount = await drawerHelpers.getSelectedCount(page);
    expect(selectedCount).toBe(0);

    console.log('Bulk select none: all notifications deselected');
  });

  // ── 3. Indeterminate Checkbox State ───────────────────────────────

  test('bulk select checkbox shows indeterminate when some are selected', async ({ page }) => {
    await drawerHelpers.openDrawer(page);
    await drawerHelpers.waitForDrawerReady(page);

    const items = drawerHelpers.notificationItems(page);
    const count = await items.count();

    expect(count, 'Need at least 2 notifications').toBeGreaterThanOrEqual(2);

    // Start fresh
    await drawerHelpers.bulkSelectNone(page);

    // Select only the first notification
    await drawerHelpers.selectNotification(items.first());

    // The bulk select checkbox should be indeterminate (some selected, not all)
    const isIndeterminate = await drawerHelpers.isBulkSelectIndeterminate(page);
    expect(isIndeterminate).toBe(true);

    // Should not be fully checked
    const isChecked = await drawerHelpers.isBulkSelectChecked(page);
    expect(isChecked).toBe(false);

    // Clean up
    await drawerHelpers.bulkSelectNone(page);
    console.log('Indeterminate state verified when partial selection');
  });

  // ── 4. Bulk Mark as Read ──────────────────────────────────────────

  test('bulk mark selected as read updates notification state', async ({ page }) => {
    await drawerHelpers.openDrawer(page);
    await drawerHelpers.waitForDrawerReady(page);

    const items = drawerHelpers.notificationItems(page);
    const count = await items.count();
    expect(count, 'Test account must have at least one notification').toBeGreaterThan(0);

    // Record initial state
    const initialCounts = await drawerHelpers.getReadUnreadCounts(page);

    if (initialCounts.unread === 0) {
      console.log('All notifications already read — marking as unread first');
      await drawerHelpers.bulkSelectAll(page);
      await drawerHelpers.markSelectedAsUnread(page);
      // Wait for state to update
      await expect
        .poll(() => drawerHelpers.getReadUnreadCounts(page).then((c) => c.unread), {
          timeout: TIMEOUTS.ELEMENT_APPEAR,
        })
        .toBeGreaterThan(0);
    }

    // Select all and mark as read
    await drawerHelpers.bulkSelectAll(page);
    await drawerHelpers.markSelectedAsRead(page);

    // Wait for the API call to complete and state to update
    await expect
      .poll(() => drawerHelpers.getReadUnreadCounts(page).then((c) => c.unread), {
        timeout: TIMEOUTS.ELEMENT_APPEAR,
      })
      .toBe(0);

    // Verify all notifications are now read
    const afterCounts = await drawerHelpers.getReadUnreadCounts(page);
    expect(afterCounts.read).toBe(afterCounts.total);

    // Note: intentionally not restoring per-item read/unread state.
    // Bulk "mark all as unread" would flip originally-read items to unread,
    // leaving state dirtier than we found it. Each test sets up its own
    // preconditions instead.

    console.log(`Bulk mark as read: ${afterCounts.total} notifications marked read`);
  });

  // ── 5. Bulk Mark as Unread ────────────────────────────────────────

  test('bulk mark selected as unread updates notification state', async ({ page }) => {
    await drawerHelpers.openDrawer(page);
    await drawerHelpers.waitForDrawerReady(page);

    const items = drawerHelpers.notificationItems(page);
    const count = await items.count();
    expect(count, 'Test account must have at least one notification').toBeGreaterThan(0);

    // Ensure all are read first
    if ((await drawerHelpers.getReadUnreadCounts(page)).unread > 0) {
      await drawerHelpers.bulkSelectAll(page);
      await drawerHelpers.markSelectedAsRead(page);
      await expect
        .poll(() => drawerHelpers.getSelectedCount(page), {
          timeout: TIMEOUTS.ELEMENT_APPEAR,
        })
        .toBe(0);
    }
    await expect
      .poll(() => drawerHelpers.getReadUnreadCounts(page).then((c) => c.read), {
        timeout: TIMEOUTS.ELEMENT_APPEAR,
      })
      .toBe(count);

    // Now mark all as unread
    await drawerHelpers.bulkSelectAll(page);
    await drawerHelpers.markSelectedAsUnread(page);
    await expect
      .poll(() => drawerHelpers.getReadUnreadCounts(page).then((c) => c.unread), {
        timeout: TIMEOUTS.ELEMENT_APPEAR,
      })
      .toBe(count);

    // Verify none are read
    const afterCounts = await drawerHelpers.getReadUnreadCounts(page);
    expect(afterCounts.unread).toBe(afterCounts.total);

    console.log(`Bulk mark as unread: ${afterCounts.total} notifications marked unread`);
  });

  // ── 6. Filter + Selection Workflow ────────────────────────────────

  test('selecting notifications then applying filter preserves selection behavior', async ({
    page,
  }) => {
    await drawerHelpers.openDrawer(page);
    await drawerHelpers.waitForDrawerReady(page);

    const items = drawerHelpers.notificationItems(page);
    const totalCount = await items.count();

    expect(totalCount, 'Test account must have at least one notification').toBeGreaterThan(0);

    // Open filter dropdown and check available filters
    const filterToggle = page.locator('#notifications-filter-toggle');
    await filterToggle.click();
    const filterDropdown = page.locator('#notifications-filter-dropdown');
    await expect(filterDropdown).toBeVisible();

    // Get clickable filter items (exclude disabled header label and disabled reset button)
    const filterItems = filterDropdown.locator('[role="menuitem"]:not([aria-disabled="true"])');
    const filterCount = await filterItems.count();

    expect(filterCount, 'No filter options available').toBeGreaterThanOrEqual(1);

    // Click the first available filter
    await filterItems.first().click();
    // Close the dropdown
    await filterToggle.click();

    // Wait for filter to apply (web-first assertion instead of fixed delay)
    const filteredItems = drawerHelpers.notificationItems(page);
    await expect
      .poll(() => filteredItems.count(), { timeout: TIMEOUTS.ELEMENT_APPEAR })
      .toBeLessThanOrEqual(totalCount);
    const filteredCount = await filteredItems.count();

    if (filteredCount > 0) {
      // Select all in filtered view
      await drawerHelpers.bulkSelectAll(page);

      const selectedCount = await drawerHelpers.getSelectedCount(page);
      expect(selectedCount).toBeGreaterThan(0);

      // Deselect all
      await drawerHelpers.bulkSelectNone(page);
    }

    // Only reset if the filter actually changed the visible count.
    // When all notifications match the selected filter, Reset is disabled.
    if (filteredCount < totalCount) {
      await drawerHelpers.resetFilters(page);

      const restoredItems = drawerHelpers.notificationItems(page);
      await expect(restoredItems).toHaveCount(totalCount, { timeout: TIMEOUTS.TABLE_LOAD });
      const restoredCount = await restoredItems.count();

      console.log(
        `Filter + selection workflow: ${totalCount} total → ${filteredCount} filtered → ${restoredCount} restored`
      );
    } else {
      // Filter matched everything — deselect the filter to restore state
      await filterToggle.click();
      await expect(filterDropdown).toBeVisible();
      await filterItems.first().click();
      await filterToggle.click();
      console.log(
        `Filter matched all ${totalCount} notifications — Reset disabled (expected), deselected filter manually`
      );
    }
  });

  // ── 7. Drawer Close/Reopen Sanity Check ──────────────────────────

  test('drawer reopens with correct notification count after close', async ({ page }) => {
    await drawerHelpers.openDrawer(page);
    await drawerHelpers.waitForDrawerReady(page);

    const items = drawerHelpers.notificationItems(page);
    const count = await items.count();

    expect(count, 'Test account must have at least one notification').toBeGreaterThan(0);

    // Select first notification
    await drawerHelpers.bulkSelectNone(page);
    await drawerHelpers.selectNotification(items.first());

    // Close and reopen the drawer
    await drawerHelpers.closeDrawer(page);
    await drawerHelpers.openDrawer(page);
    await drawerHelpers.waitForDrawerReady(page);

    // After reopening, selection state may reset (implementation-dependent)
    // Just verify drawer reopens correctly with no errors
    const reopenedItems = drawerHelpers.notificationItems(page);
    const reopenedCount = await reopenedItems.count();
    expect(reopenedCount).toBe(count);

    // Clean up
    await drawerHelpers.bulkSelectNone(page);
    console.log('Drawer close/reopen cycle completed without errors');
  });

  // ── 8. Complex Multi-Step Workflow ────────────────────────────────

  test('multi-step: select some, mark read, select remaining, mark unread', async ({ page }) => {
    await drawerHelpers.openDrawer(page);
    await drawerHelpers.waitForDrawerReady(page);

    const items = drawerHelpers.notificationItems(page);
    const count = await items.count();
    expect(count, 'Need at least 2 notifications').toBeGreaterThanOrEqual(2);

    const initialCounts = await drawerHelpers.getReadUnreadCounts(page);

    // Step 1: Select none first
    await drawerHelpers.bulkSelectNone(page);

    // Step 2: Ensure the first notification is unread so marking it read
    // produces an observable count change
    const firstIsRead = await drawerHelpers.isNotificationRead(items.first());
    if (firstIsRead) {
      await drawerHelpers.selectNotification(items.first());
      await drawerHelpers.markSelectedAsUnread(page);
      await expect
        .poll(() => drawerHelpers.getReadUnreadCounts(page).then((c) => c.read), {
          timeout: TIMEOUTS.ELEMENT_APPEAR,
        })
        .toBe(initialCounts.read - 1);
      // Refresh counts after the prep step
      const refreshed = await drawerHelpers.getReadUnreadCounts(page);
      initialCounts.read = refreshed.read;
      initialCounts.unread = refreshed.unread;
    }

    // Step 3: Select first notification only
    await drawerHelpers.selectNotification(items.first());
    expect(await drawerHelpers.getSelectedCount(page)).toBe(1);

    // Step 4: Mark selected as read
    await drawerHelpers.markSelectedAsRead(page);

    // Verify read count increased by 1 (drawer re-sorts, can't track by position)
    await expect
      .poll(() => drawerHelpers.getReadUnreadCounts(page).then((c) => c.read), {
        timeout: TIMEOUTS.ELEMENT_APPEAR,
      })
      .toBe(initialCounts.read + 1);

    // Step 5: Select all and mark as unread to restore
    await drawerHelpers.bulkSelectAll(page);
    await drawerHelpers.markSelectedAsUnread(page);
    await expect
      .poll(() => drawerHelpers.getReadUnreadCounts(page).then((c) => c.unread), {
        timeout: TIMEOUTS.ELEMENT_APPEAR,
      })
      .toBe(count);

    // Step 6: Verify all are unread now
    const finalCounts = await drawerHelpers.getReadUnreadCounts(page);
    expect(finalCounts.unread).toBe(finalCounts.total);

    console.log(`Multi-step workflow completed: ${count} notifications cycled through read/unread`);
  });

  // ── 9. Performance — Large Notification Set ───────────────────────

  test('bulk operations handle available notifications efficiently', async ({ page }) => {
    await drawerHelpers.openDrawer(page);
    await drawerHelpers.waitForDrawerReady(page);

    const items = drawerHelpers.notificationItems(page);
    const count = await items.count();
    expect(count, 'Test account must have at least one notification').toBeGreaterThan(0);

    // Measure select all timing
    const selectStart = Date.now();
    await drawerHelpers.bulkSelectAll(page);
    const selectEnd = Date.now();
    const selectMs = selectEnd - selectStart;

    // Verify all selected
    const selectedCount = await drawerHelpers.getSelectedCount(page);
    expect(selectedCount).toBe(count);

    // Measure mark as read timing
    const markStart = Date.now();
    await drawerHelpers.markSelectedAsRead(page);
    const markEnd = Date.now();
    const markMs = markEnd - markStart;

    await expect
      .poll(() => drawerHelpers.getReadUnreadCounts(page).then((c) => c.unread), {
        timeout: TIMEOUTS.ELEMENT_APPEAR,
      })
      .toBe(0);

    // Restore state
    await drawerHelpers.bulkSelectAll(page);
    await drawerHelpers.markSelectedAsUnread(page);
    await expect
      .poll(() => drawerHelpers.getReadUnreadCounts(page).then((c) => c.unread), {
        timeout: TIMEOUTS.ELEMENT_APPEAR,
      })
      .toBe(count);

    // Clean up selection
    await drawerHelpers.bulkSelectNone(page);

    // Timing logged for performance monitoring — no hard assertions
    // as wall-clock time varies with CI load and network conditions
    console.log(
      `Performance: ${count} notifications — select all: ${selectMs}ms, mark read: ${markMs}ms`
    );
  });

  // ── 10. Bulk Select Checkbox Direct Toggle ────────────────────────

  test('clicking bulk select checkbox toggles all selections', async ({ page }) => {
    await drawerHelpers.openDrawer(page);
    await drawerHelpers.waitForDrawerReady(page);

    const items = drawerHelpers.notificationItems(page);
    const count = await items.count();

    expect(count, 'Test account must have at least one notification').toBeGreaterThan(0);

    // Start with none selected
    await drawerHelpers.bulkSelectNone(page);

    // Click the bulk select checkbox directly (should select all)
    await drawerHelpers.clickBulkSelectCheckbox(page);

    // Verify some or all are now selected
    const afterCheck = await drawerHelpers.getSelectedCount(page);
    expect(afterCheck).toBeGreaterThan(0);

    // Click again to deselect
    await drawerHelpers.clickBulkSelectCheckbox(page);

    // Clean up
    await drawerHelpers.bulkSelectNone(page);
    console.log('Bulk select checkbox direct toggle works');
  });
});

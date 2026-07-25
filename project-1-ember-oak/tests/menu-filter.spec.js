const { test, expect } = require('@playwright/test');
const { PAGE_URL, MENU_CATEGORIES } = require('./helpers');

/**
 * Menu filtering — TC-09 of QA-TEST-PLAN.md
 *
 * Implemented as an ARIA tablist, which brings obligations beyond "the right
 * items show": one tab stop for the whole group, arrow keys to move within
 * it, and selection state exposed to assistive technology. All of that is
 * covered here — a filter that works only with a mouse is half a feature.
 */
test.describe('Menu filter', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE_URL);
  });

  const visibleItems = (page) => page.locator('.menu-item:not([hidden])');

  test('TC-09: shows the whole menu by default', async ({ page }) => {
    await expect(visibleItems(page)).toHaveCount(MENU_CATEGORIES.all);
    await expect(page.getByRole('tab', { name: 'Everything' })).toHaveAttribute('aria-selected', 'true');
  });

  test('TC-09a: each category narrows the menu to its own items', async ({ page }) => {
    for (const [label, category] of [['Coffee', 'coffee'], ['Food', 'food'], ['Cold', 'cold']]) {
      await page.getByRole('tab', { name: label }).click();

      await expect(visibleItems(page)).toHaveCount(MENU_CATEGORIES[category]);

      // Nothing from another category may leak through.
      const categories = await visibleItems(page).evaluateAll((items) =>
        items.map((i) => i.dataset.category)
      );
      expect(new Set(categories)).toEqual(new Set([category]));
    }
  });

  test('TC-09b: returning to Everything restores the full menu', async ({ page }) => {
    await page.getByRole('tab', { name: 'Food' }).click();
    await expect(visibleItems(page)).toHaveCount(MENU_CATEGORIES.food);

    await page.getByRole('tab', { name: 'Everything' }).click();
    await expect(visibleItems(page)).toHaveCount(MENU_CATEGORIES.all);
  });

  test('TC-09c: selection state moves with the active tab', async ({ page }) => {
    await page.getByRole('tab', { name: 'Coffee' }).click();

    await expect(page.getByRole('tab', { name: 'Coffee' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: 'Everything' })).toHaveAttribute('aria-selected', 'false');

    // The panel must name the tab that produced its contents.
    await expect(page.locator('#menuGrid')).toHaveAttribute('aria-labelledby', 'filter-coffee');
  });

  test('TC-09d: hidden items leave the accessibility tree, not just the layout', async ({ page }) => {
    await page.getByRole('tab', { name: 'Cold' }).click();

    // A coffee heading must be genuinely gone, not merely invisible —
    // otherwise a screen reader still reads a menu of ten.
    await expect(page.getByRole('heading', { name: 'Flat white' })).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Iced latte' })).toBeVisible();
  });

  test('TC-09e: the result count is announced', async ({ page }) => {
    const count = page.locator('#menuCount');
    await expect(count).toHaveAttribute('aria-live', 'polite');

    await page.getByRole('tab', { name: 'Coffee' }).click();
    await expect(count).toHaveText('Showing 4 of 10 items.');

    await page.getByRole('tab', { name: 'Everything' }).click();
    await expect(count).toHaveText('Showing 10 of 10 items.');
  });

  test('TC-09f: arrow keys move between tabs', async ({ page }) => {
    const everything = page.getByRole('tab', { name: 'Everything' });
    await everything.focus();

    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Coffee' })).toBeFocused();
    await expect(visibleItems(page)).toHaveCount(MENU_CATEGORIES.coffee);

    await page.keyboard.press('ArrowLeft');
    await expect(everything).toBeFocused();
    await expect(visibleItems(page)).toHaveCount(MENU_CATEGORIES.all);
  });

  test('TC-09g: arrow keys wrap around the ends of the group', async ({ page }) => {
    await page.getByRole('tab', { name: 'Everything' }).focus();
    await page.keyboard.press('ArrowLeft');

    await expect(page.getByRole('tab', { name: 'Cold' })).toBeFocused();
  });

  test('TC-09h: Home and End jump to the first and last tab', async ({ page }) => {
    await page.getByRole('tab', { name: 'Coffee' }).focus();

    await page.keyboard.press('End');
    await expect(page.getByRole('tab', { name: 'Cold' })).toBeFocused();

    await page.keyboard.press('Home');
    await expect(page.getByRole('tab', { name: 'Everything' })).toBeFocused();
  });

  test('TC-09i: the group is a single tab stop', async ({ page }) => {
    // Roving tabindex: Tab reaches the filter once, arrows move inside it.
    // Four separate tab stops would make the menu tedious to pass through.
    const tabIndexes = await page.locator('.menu-filter [role="tab"]').evaluateAll((tabs) =>
      tabs.map((t) => t.tabIndex)
    );

    expect(tabIndexes.filter((i) => i === 0)).toHaveLength(1);
    expect(tabIndexes.filter((i) => i === -1)).toHaveLength(3);
  });
});

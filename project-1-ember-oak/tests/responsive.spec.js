const { test, expect } = require('@playwright/test');
const path = require('path');
const { PAGE_URL, VIEWPORTS } = require('./helpers');

/**
 * Responsive layout — TC-05 of QA-TEST-PLAN.md
 *
 * Breakpoint tests drive the viewport directly, so they run on the desktop
 * engines only. The Mobile Chrome and Mobile Safari projects cover real
 * device metrics (touch, device pixel ratio) through the other specs.
 */
test.describe('Responsive layout', () => {
  test.skip(({ isMobile }) => isMobile, 'Breakpoint sweep drives the viewport itself');

  for (const viewport of VIEWPORTS) {
    test(`TC-05: no horizontal overflow at ${viewport.name} (${viewport.width}px)`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(PAGE_URL);

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));

      // A page wider than its viewport is the single most common mobile defect.
      expect(
        overflow.scrollWidth,
        `page scrolls horizontally at ${viewport.width}px`
      ).toBeLessThanOrEqual(overflow.clientWidth);
    });
  }

  test('TC-05a: navigation collapses to a toggle below 760px', async ({ page }) => {
    await page.goto(PAGE_URL);

    // Above the breakpoint: links visible, toggle hidden.
    await page.setViewportSize({ width: 1024, height: 800 });
    await expect(page.locator('#navToggle')).toBeHidden();
    await expect(page.locator('#navLinks')).toBeVisible();

    // Below it: toggle takes over and the panel starts closed.
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.locator('#navToggle')).toBeVisible();
    await expect(page.locator('#navToggle')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#navLinks')).toBeHidden();
  });

  test('TC-05b: mobile menu opens, navigates and closes again', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(PAGE_URL);

    await page.locator('#navToggle').click();
    await expect(page.locator('#navLinks')).toBeVisible();
    await expect(page.locator('#navToggle')).toHaveAttribute('aria-expanded', 'true');

    // Choosing a destination should dismiss the panel, not leave it covering the page.
    await page.locator('#navLinks a[href="#menu"]').click();
    await expect(page.locator('#navLinks')).toBeHidden();
    await expect(page.locator('#navToggle')).toHaveAttribute('aria-expanded', 'false');
  });

  test('TC-05c: layout grids collapse to one column below 820px', async ({ page }) => {
    await page.goto(PAGE_URL);

    await page.setViewportSize({ width: 1024, height: 800 });
    const wideColumns = await page.locator('.book-grid').evaluate(
      (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length
    );
    expect(wideColumns).toBe(2);

    await page.setViewportSize({ width: 375, height: 812 });
    const narrowColumns = await page.locator('.book-grid').evaluate(
      (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length
    );
    expect(narrowColumns).toBe(1);
  });

  test('TC-05d: interactive controls meet the minimum touch target size', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(PAGE_URL);

    // WCAG 2.2 SC 2.5.8 (AA) sets the floor at 24x24 CSS pixels.
    const MIN_TOUCH_TARGET = 24;

    const controls = [
      { selector: '#navToggle', label: 'menu toggle' },
      { selector: 'button[type="submit"]', label: 'submit button' },
      { selector: '.btn-primary', label: 'primary call to action' },
      { selector: '.menu-filter [role="tab"]', label: 'menu filter tab' },
    ];

    for (const { selector, label } of controls) {
      const box = await page.locator(selector).first().boundingBox();
      expect(box, `${label} should be rendered`).not.toBeNull();
      expect(box.width, `${label} width`).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
      expect(box.height, `${label} height`).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    }
  });

  test('TC-05f: the status badge is dropped when the header runs out of room', async ({ page }) => {
    await page.goto(PAGE_URL);

    await page.setViewportSize({ width: 640, height: 900 });
    await expect(page.locator('#statusBadge')).toBeVisible();

    // Below 560px the badge would crowd the logo; the Visit section still
    // spells the same status out in full, so nothing is actually lost.
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.locator('#statusBadge')).toBeHidden();
    await expect(page.locator('#hoursStatusLabel')).not.toBeEmpty();
  });

  test('TC-05e: booking form stacks to a single column on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(PAGE_URL);

    const nameBox = await page.locator('#name').boundingBox();
    const emailBox = await page.locator('#email').boundingBox();

    // Side-by-side fields at 375px would leave each one unusably narrow.
    expect(emailBox.y, 'email should sit below name, not beside it').toBeGreaterThan(nameBox.y);
  });

  test('@screenshot capture reference screenshots for the case study', async ({ page }) => {
    const shots = [
      { name: 'mobile', width: 375, height: 812 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'desktop', width: 1440, height: 900 },
    ];

    for (const shot of shots) {
      await page.setViewportSize({ width: shot.width, height: shot.height });
      await page.goto(PAGE_URL);
      await page.screenshot({
        path: path.join(__dirname, '..', 'docs', 'screenshots', `${shot.name}.png`),
        fullPage: true,
      });
    }
  });
});

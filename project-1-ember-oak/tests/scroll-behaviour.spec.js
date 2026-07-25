const { test, expect } = require('@playwright/test');
const { PAGE_URL } = require('./helpers');

/**
 * Scroll reveal and section spy — TC-10 of QA-TEST-PLAN.md
 *
 * Both are driven by IntersectionObserver. The reveal is the case that most
 * often ships broken: if the observer never fires, content stays at opacity 0
 * and the page looks empty to the visitor while passing every content test.
 * So the tests assert the transition, not merely the end state.
 */
test.describe('Scroll reveal', () => {
  test('TC-10: content below the fold starts hidden and appears on scroll', async ({ page }) => {
    await page.goto(PAGE_URL);

    const firstItem = page.locator('.menu-item').first();

    // The hero fills the viewport, so the menu has not been reached yet.
    await expect(firstItem).not.toHaveClass(/revealed/);

    await firstItem.scrollIntoViewIfNeeded();
    await expect(firstItem).toHaveClass(/revealed/);
  });

  test('TC-10a: revealed content stays revealed when scrolled away from', async ({ page }) => {
    await page.goto(PAGE_URL);

    const firstItem = page.locator('.menu-item').first();
    await firstItem.scrollIntoViewIfNeeded();
    await expect(firstItem).toHaveClass(/revealed/);

    // Re-hiding on the way back up is a common and disorienting bug.
    await page.locator('#book').scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(firstItem).toHaveClass(/revealed/);
  });

  test('TC-10b: reduced motion reveals everything up front', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(PAGE_URL);

    // No animation means no reason to withhold content — every element is
    // revealed on load rather than waiting for a scroll that may never come.
    const unrevealed = await page.locator('[data-reveal]:not(.revealed)').count();
    expect(unrevealed).toBe(0);
  });

  test('TC-10c: revealed content is fully opaque and in place', async ({ page }) => {
    await page.goto(PAGE_URL);

    const firstItem = page.locator('.menu-item').first();
    await firstItem.scrollIntoViewIfNeeded();
    await expect(firstItem).toHaveClass(/revealed/);

    // Polled rather than read once: the class lands when the transition
    // starts, so a single read catches the element mid-fade.
    await expect
      .poll(() => firstItem.evaluate((el) => parseFloat(getComputedStyle(el).opacity)))
      .toBe(1);

    /* Polled as well: the cards carry a stagger delay, so opacity and
       transform can settle a frame apart under load. */
    await expect
      .poll(() => firstItem.evaluate((el) => getComputedStyle(el).transform))
      .toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  });
});

test.describe('Section spy', () => {
  test.skip(({ isMobile }) => isMobile, 'Navigation links are inside the closed mobile panel');

  test('TC-10d: the navigation marks the section being read', async ({ page }) => {
    await page.goto(PAGE_URL);

    await page.locator('#menu').scrollIntoViewIfNeeded();
    await expect(page.locator('#navLinks a[href="#menu"]')).toHaveAttribute('aria-current', 'true');

    await page.locator('#about').scrollIntoViewIfNeeded();
    await expect(page.locator('#navLinks a[href="#about"]')).toHaveAttribute('aria-current', 'true');
  });

  test('TC-10e: only one section is marked at a time', async ({ page }) => {
    await page.goto(PAGE_URL);

    await page.locator('#book').scrollIntoViewIfNeeded();
    await expect(page.locator('#navLinks a[href="#book"]')).toHaveAttribute('aria-current', 'true');

    await expect(page.locator('#navLinks a[aria-current="true"]')).toHaveCount(1);
  });
});

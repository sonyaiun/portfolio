const { test, expect } = require('@playwright/test');
const { PAGE_URL } = require('./helpers');

/**
 * Scroll-driven chrome — TC-14 and TC-15 of QA-TEST-PLAN.md
 *
 * The header, the reading progress rule and the mobile reserve bar all react
 * to scroll position. Scrolling is done with behaviour 'instant': the page
 * sets `scroll-behavior: smooth`, which would otherwise leave every assertion
 * racing an animation.
 */

const scrollTo = (page, top) =>
  page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);

const scaleXOf = (locator) =>
  locator.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).a);

test.describe('Header and reading progress', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE_URL);
  });

  test('TC-15: the header condenses once the page has moved', async ({ page }) => {
    const nav = page.locator('#siteNav');
    await expect(nav).not.toHaveClass(/is-scrolled/);

    await scrollTo(page, 400);
    await expect(nav).toHaveClass(/is-scrolled/);

    // And returns to its full height at the top, rather than sticking.
    await scrollTo(page, 0);
    await expect(nav).not.toHaveClass(/is-scrolled/);
  });

  test('TC-15a: the header is shorter in its condensed state', async ({ page }) => {
    const nav = page.locator('#siteNav');
    const tall = (await nav.boundingBox()).height;

    await scrollTo(page, 400);
    await expect(nav).toHaveClass(/is-scrolled/);

    await expect.poll(async () => (await nav.boundingBox()).height).toBeLessThan(tall);
  });

  test('TC-15b: reading progress tracks position through the document', async ({ page }) => {
    const bar = page.locator('#scrollProgress');

    expect(await scaleXOf(bar)).toBeCloseTo(0, 2);

    await scrollTo(page, 99999); // bottom
    await expect.poll(() => scaleXOf(bar)).toBeGreaterThan(0.97);

    await scrollTo(page, 0);
    await expect.poll(() => scaleXOf(bar)).toBeLessThan(0.03);
  });

  test('TC-15c: the progress rule is decorative, not announced', async ({ page }) => {
    await expect(page.locator('#scrollProgress')).toHaveAttribute('aria-hidden', 'true');
  });
});

/**
 * The reserve bar only exists below 760px. These drive the viewport directly,
 * so they run on the desktop engines; the mobile device projects cover the
 * rest of the suite at real device metrics.
 */
test.describe('Mobile reserve bar', () => {
  test.skip(({ isMobile }) => isMobile, 'Drives the viewport itself');

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(PAGE_URL);
  });

  test('TC-14: stays out of the way until the hero is behind you', async ({ page }) => {
    const bar = page.locator('#reserveBar');
    await expect(bar).toBeHidden();

    await scrollTo(page, 1200);
    await expect(bar).toBeVisible();
  });

  test('TC-14a: stands down before the booking section arrives', async ({ page }) => {
    const bar = page.locator('#reserveBar');
    await scrollTo(page, 1200);
    await expect(bar).toBeVisible();

    // It must never cover the form it points at.
    await page.locator('#book').scrollIntoViewIfNeeded();
    await expect(bar).toBeHidden();
  });

  test('TC-14b: does not sit over the submit button', async ({ page }) => {
    await page.locator('#book').scrollIntoViewIfNeeded();
    const submit = page.getByRole('button', { name: 'Confirm reservation' });
    await submit.scrollIntoViewIfNeeded();

    const bar = await page.locator('#reserveBar').boundingBox();
    const button = await submit.boundingBox();

    // Either the bar is gone entirely, or it clears the button.
    if (bar) {
      expect(button.y + button.height).toBeLessThanOrEqual(bar.y);
    }
  });

  test('TC-14c: leaves the tab order while parked off-screen', async ({ page }) => {
    // The lesson from DEF-02: a control moved out of sight with transform
    // alone is still focusable, and keyboard users land on nothing.
    const visibility = await page
      .locator('#reserveBar')
      .evaluate((el) => getComputedStyle(el).visibility);

    expect(visibility).toBe('hidden');
  });

  test('TC-14d: mirrors the trading status shown elsewhere', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-07-27T10:00:00') });
    await page.goto(PAGE_URL);

    await expect(page.locator('#reserveBar')).toHaveAttribute('data-state', 'open');
    await expect(page.locator('#reserveBarStatus')).toHaveText('Open now');
  });

  test('TC-14e: is not part of the desktop layout at all', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await scrollTo(page, 1200);

    const display = await page
      .locator('#reserveBar')
      .evaluate((el) => getComputedStyle(el).display);

    expect(display).toBe('none');
  });
});

/**
 * The filter indicator is a single rule that travels between tabs rather than
 * four rules appearing and disappearing.
 */
test.describe('Filter indicator', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE_URL);
    await page.locator('.menu-filter').scrollIntoViewIfNeeded();
  });

  test('TC-09j: the indicator sits under the selected tab and moves with it', async ({ page }) => {
    const indicator = page.locator('#filterIndicator');

    const alignedWith = async (name) => {
      const tab = await page.getByRole('tab', { name }).boundingBox();
      const rule = await indicator.boundingBox();
      return { tab, rule };
    };

    /* Polled rather than read once: the indicator is re-measured when the web
       font swaps in, which can happen after the page is otherwise ready. */
    const widthGap = async (name) => {
      const { tab, rule } = await alignedWith(name);
      return Math.abs(rule.width - tab.width);
    };
    const offsetGap = async (name) => {
      const { tab, rule } = await alignedWith(name);
      return Math.abs(rule.x - tab.x);
    };

    await expect.poll(() => widthGap('Everything')).toBeLessThan(1);
    await expect.poll(() => offsetGap('Everything')).toBeLessThan(1);

    const startX = (await indicator.boundingBox()).x;
    await page.getByRole('tab', { name: 'Food' }).click();

    // It travels rather than jumping — and lands on the new tab.
    await expect.poll(async () => (await indicator.boundingBox()).x).toBeGreaterThan(startX);
    await expect.poll(() => widthGap('Food')).toBeLessThan(1);
    await expect.poll(() => offsetGap('Food')).toBeLessThan(1);
  });
});

const { test, expect } = require('@playwright/test');
const { PAGE_URL, VALID_BOOKING, fillBookingForm, futureDate } = require('./helpers');

/**
 * Accessibility and motion — TC-06 and TC-07 of QA-TEST-PLAN.md
 *
 * Cross-browser parity (TC-07) comes from the project matrix in
 * playwright.config.js: every test here runs on Chromium, Firefox and WebKit.
 */
test.describe('Keyboard accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE_URL);
  });

  test('TC-06: a skip link is the first stop for keyboard users', async ({ page }) => {
    const skipLink = page.locator('.skip-link');

    // Asserted structurally rather than by pressing Tab: WebKit does not put
    // links in the tab sequence unless macOS Full Keyboard Access is enabled,
    // so a Tab-based check would report a browser setting as a site defect.
    const firstFocusableClass = await page.evaluate(() => {
      const focusable = document.querySelector(
        'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      return focusable ? focusable.className : null;
    });
    expect(firstFocusableClass, 'skip link should precede all other controls').toContain('skip-link');

    await expect(skipLink).toHaveAttribute('href', '#main');
    await expect(page.locator('#main')).toHaveCount(1);

    // Parked off-screen until focused, then pulled into view.
    const hiddenBox = await skipLink.boundingBox();
    expect(hiddenBox.x, 'skip link should sit off-screen when unfocused').toBeLessThan(0);

    await skipLink.focus();
    const focusedBox = await skipLink.boundingBox();
    expect(focusedBox.x, 'skip link should become visible on focus').toBeGreaterThanOrEqual(0);
  });

  test('TC-06a: the whole booking form is reachable in document order', async ({ page }) => {
    // The time field is disabled — and so unreachable — until a date exists,
    // which is the intended behaviour rather than a gap in the tab order.
    await page.locator('#date').fill(futureDate(7));
    await expect(page.locator('#time')).toBeEnabled();

    await page.locator('#name').focus();

    // A date input is not one tab stop: Chromium splits it into day, month and
    // year segments, and engines disagree on how many presses it takes to leave.
    // So walk forward and assert the controls are *encountered in order*,
    // rather than assuming one Tab per control.
    const expected = ['name', 'email', 'date', 'time', 'guests'];
    const seen = [];

    for (let i = 0; i < 20 && seen.length < expected.length; i++) {
      const current = await page.evaluate(() => document.activeElement?.id || null);
      if (current && current === expected[seen.length]) seen.push(current);
      await page.keyboard.press('Tab');
    }

    expect(seen, 'form controls should be reachable in document order').toEqual(expected);

    // The submit button is checked by focus rather than by Tab: WebKit keeps
    // buttons out of the tab sequence by default (Safari's Full Keyboard
    // Access setting), which is browser behaviour, not a defect in the page.
    const submit = page.getByRole('button', { name: 'Confirm reservation' });
    await submit.focus();
    await expect(submit).toBeFocused();

    // It must still come after the last field in document order.
    const submitFollowsGuests = await page.evaluate(() => {
      const guests = document.getElementById('guests');
      const button = document.querySelector('#bookingForm button[type="submit"]');
      return !!(guests.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(submitFollowsGuests).toBe(true);
  });

  test('TC-06b: a reservation can be completed without a mouse', async ({ page }) => {
    const date = futureDate(7);
    await page.locator('#name').focus();

    await page.keyboard.type(VALID_BOOKING.name);
    await page.keyboard.press('Tab');
    await page.keyboard.type(VALID_BOOKING.email);

    // Date and select widgets differ across engines, so set those directly
    // and drive the submission itself from the keyboard.
    await fillBookingForm(page, {
      date,
      time: VALID_BOOKING.time,
      guests: VALID_BOOKING.guests,
    });

    await page.getByRole('button', { name: 'Confirm reservation' }).focus();
    await page.keyboard.press('Enter');

    await expect(page.locator('#confirmation')).toBeVisible();
  });

  test('TC-06h: focus moves to the confirmation once a table is held', async ({ page }) => {
    await fillBookingForm(page, { ...VALID_BOOKING, date: futureDate(7) });
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    // The form the guest was standing in has gone; leaving focus on a
    // detached control would strand a screen reader mid-page.
    await expect(page.locator('#confirmation')).toBeFocused();
  });

  test('TC-06c: focus is visible on interactive elements', async ({ page }) => {
    const outline = await page.locator('#name').evaluate((el) => {
      el.focus();
      const style = getComputedStyle(el);
      return { width: style.outlineWidth, style: style.outlineStyle };
    });

    // The stylesheet sets a 3px ochre outline on :focus-visible.
    expect(outline.style).not.toBe('none');
    expect(parseFloat(outline.width)).toBeGreaterThan(0);
  });

  test('TC-06d: the closed mobile menu is removed from the tab order', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(PAGE_URL);

    // Links sitting off-screen must not be focusable, or keyboard users tab
    // into a panel they cannot see.
    const menuLink = page.locator('#navLinks a[href="#menu"]');
    await expect(menuLink).toBeHidden();

    await page.locator('#navToggle').click();
    await expect(menuLink).toBeVisible();
    await menuLink.focus();
    await expect(menuLink).toBeFocused();
  });

  test('TC-06e: status messages are announced to assistive technology', async ({ page }) => {
    const message = page.locator('#formMsg');

    // A live region is what turns a visual confirmation into an audible one.
    await expect(message).toHaveAttribute('role', 'status');
    await expect(message).toHaveAttribute('aria-live', 'polite');
  });

  test('TC-06f: every form control has an associated label', async ({ page }) => {
    for (const [id, label] of Object.entries({
      name: 'Name',
      email: 'Email',
      date: 'Date',
      time: 'Time',
      guests: 'Guests',
    })) {
      await expect(page.getByLabel(label)).toHaveAttribute('id', id);
    }
  });

  test('TC-06g: the page exposes landmark structure', async ({ page }) => {
    await expect(page.locator('main#main')).toHaveCount(1);
    await expect(page.getByRole('navigation')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveCount(1);
  });
});

test.describe('Reduced motion', () => {
  test('TC-07: honours prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(PAGE_URL);

    const steam = await page.locator('.steam').first().evaluate(
      (el) => getComputedStyle(el).animationDuration
    );

    // The stylesheet collapses animations to 0.01ms under reduced motion.
    expect(parseFloat(steam)).toBeLessThan(1);

    const scrollBehavior = await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior
    );
    expect(scrollBehavior).toBe('auto');
  });

  test('TC-07a: animation runs normally when motion is allowed', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(PAGE_URL);

    const steam = await page.locator('.steam').first().evaluate(
      (el) => getComputedStyle(el).animationDuration
    );
    expect(parseFloat(steam)).toBeGreaterThan(1);
  });
});

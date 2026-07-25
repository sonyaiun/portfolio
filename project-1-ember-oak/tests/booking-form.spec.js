const { test, expect } = require('@playwright/test');
const {
  PAGE_URL,
  VALID_BOOKING,
  fillBookingForm,
  futureDate,
  pastDate,
  today,
} = require('./helpers');

/**
 * Table booking form — TC-01 to TC-04 of QA-TEST-PLAN.md
 *
 * The form carries `novalidate`, so browser-native constraint validation is
 * switched off deliberately and every rule is the site's own JavaScript.
 * That makes the validation logic fully our responsibility to cover.
 */
test.describe('Booking form', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE_URL);
  });

  test('TC-01: accepts a valid reservation and confirms it', async ({ page }) => {
    const date = futureDate(7);
    await fillBookingForm(page, { ...VALID_BOOKING, date });

    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    const message = page.locator('#formMsg');
    await expect(message).toHaveClass(/ok/);
    await expect(message).toContainText('Mira Okonkwo');
    await expect(message).toContainText(date);
    await expect(message).toContainText('2');

    // The form must clear itself so the next guest does not inherit the last booking.
    await expect(page.locator('#name')).toHaveValue('');
    await expect(page.locator('#email')).toHaveValue('');
    await expect(page.locator('#date')).toHaveValue('');
    await expect(page.locator('#guests')).toHaveValue('');
  });

  test('TC-02: rejects an empty submission and moves focus to the first invalid field', async ({ page }) => {
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    const message = page.locator('#formMsg');
    await expect(message).toHaveText('Please fill in every field before confirming.');
    await expect(message).not.toHaveClass(/ok/);

    // Invalid fields must be flagged programmatically, not by colour alone.
    await expect(page.locator('#name')).toHaveAttribute('aria-invalid', 'true');

    // Keyboard and screen-reader users need to land on the field that needs fixing.
    await expect(page.locator('#name')).toBeFocused();
  });

  test('TC-03: rejects a malformed email and clears the error once corrected', async ({ page }) => {
    const date = futureDate(7);

    await fillBookingForm(page, {
      name: VALID_BOOKING.name,
      email: 'mira.okonkwo.example.com', // no @
      date,
      guests: VALID_BOOKING.guests,
    });
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    const message = page.locator('#formMsg');
    await expect(message).toHaveText('Please enter a valid email address.');
    await expect(message).not.toHaveClass(/ok/);
    await expect(page.locator('#email')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#email')).toBeFocused();

    // Correcting the value must lift the error state, not leave it stuck.
    await page.locator('#email').fill(VALID_BOOKING.email);
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    await expect(message).toHaveClass(/ok/);
    await expect(page.locator('#email')).toHaveAttribute('aria-invalid', 'false');
  });

  test('TC-03b: rejects other malformed email shapes', async ({ page }) => {
    const date = futureDate(7);
    const invalidEmails = ['mira@', '@example.com', 'mira@example', 'mira @example.com'];

    for (const email of invalidEmails) {
      await fillBookingForm(page, { name: VALID_BOOKING.name, email, date, guests: '2' });
      await page.getByRole('button', { name: 'Confirm reservation' }).click();

      await expect(
        page.locator('#formMsg'),
        `"${email}" should be rejected`
      ).toHaveText('Please enter a valid email address.');
    }
  });

  test('TC-04: rejects a booking date in the past', async ({ page }) => {
    await fillBookingForm(page, { ...VALID_BOOKING, date: pastDate(1) });
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    const message = page.locator('#formMsg');
    await expect(message).toHaveText('Please choose a date from today onwards.');
    await expect(message).not.toHaveClass(/ok/);
    await expect(page.locator('#date')).toHaveAttribute('aria-invalid', 'true');
  });

  test('TC-04b: accepts today as the earliest valid date', async ({ page }) => {
    await fillBookingForm(page, { ...VALID_BOOKING, date: today() });
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    await expect(page.locator('#formMsg')).toHaveClass(/ok/);
  });

  test('TC-04c: the date field advertises its minimum to the browser', async ({ page }) => {
    // Native pickers should grey out past dates rather than relying on JS alone.
    await expect(page.locator('#date')).toHaveAttribute('min', today());
  });

  test('TC-02b: a partially completed form is still rejected', async ({ page }) => {
    // Name and email only — date and guests left empty.
    await fillBookingForm(page, { name: VALID_BOOKING.name, email: VALID_BOOKING.email });
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    await expect(page.locator('#formMsg')).toHaveText('Please fill in every field before confirming.');
    await expect(page.locator('#date')).toHaveAttribute('aria-invalid', 'true');
  });

  test('TC-02c: whitespace alone does not count as a name', async ({ page }) => {
    await fillBookingForm(page, {
      name: '   ',
      email: VALID_BOOKING.email,
      date: futureDate(7),
      guests: '2',
    });
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    await expect(page.locator('#formMsg')).toHaveText('Please fill in every field before confirming.');
  });

  test('TC-01b: form fields carry name attributes for server submission', async ({ page }) => {
    // Values are handled in JS today, but a form whose inputs have no name
    // attribute silently sends nothing the day it is wired to a back end.
    for (const field of ['name', 'email', 'date', 'guests']) {
      await expect(page.locator(`#${field}`)).toHaveAttribute('name', field);
    }
  });
});

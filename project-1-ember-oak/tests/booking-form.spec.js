const { test, expect } = require('@playwright/test');
const {
  PAGE_URL,
  VALID_BOOKING,
  OPENING_HOURS,
  fillBookingForm,
  futureDate,
  nextDayOfWeek,
  pastDate,
  today,
} = require('./helpers');

/**
 * Table booking form — TC-01 to TC-04 and TC-11/TC-12 of QA-TEST-PLAN.md
 *
 * The form carries `novalidate`, so browser-native constraint validation is
 * switched off deliberately and every rule is the site's own JavaScript.
 * That makes the validation logic fully our responsibility to cover.
 */
test.describe('Booking form', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE_URL);
  });

  test('TC-01: accepts a valid reservation and issues a confirmation', async ({ page }) => {
    const date = futureDate(7);
    await fillBookingForm(page, { ...VALID_BOOKING, date });

    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    // The form gives way to the confirmation — the booking is the outcome,
    // not a line of text under a form the guest might submit twice.
    await expect(page.locator('#bookingForm')).toBeHidden();
    const confirmation = page.locator('#confirmation');
    await expect(confirmation).toBeVisible();

    await expect(page.locator('#confName')).toHaveText('Mira Okonkwo');
    await expect(page.locator('#confEmail')).toHaveText(VALID_BOOKING.email);
    await expect(page.locator('#confWhen')).toContainText('12:00');
    await expect(page.locator('#confGuests')).toHaveText('2 guests');
  });

  test('TC-12: the booking reference is well formed and readable aloud', async ({ page }) => {
    await fillBookingForm(page, { ...VALID_BOOKING, date: futureDate(7) });
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    // Ambiguous characters (0/O, 1/I) are excluded so staff can read the
    // reference over the phone without spelling corrections.
    await expect(page.locator('#bookingRef')).toHaveText(/^EO-[A-HJ-NP-Z2-9]{5}$/);
  });

  test('TC-12b: "book another table" returns a clean form', async ({ page }) => {
    await fillBookingForm(page, { ...VALID_BOOKING, date: futureDate(7) });
    await page.getByRole('button', { name: 'Confirm reservation' }).click();
    await expect(page.locator('#confirmation')).toBeVisible();

    await page.getByRole('button', { name: 'Book another table' }).click();

    await expect(page.locator('#confirmation')).toBeHidden();
    await expect(page.locator('#bookingForm')).toBeVisible();

    // No leftovers from the previous guest.
    await expect(page.locator('#name')).toHaveValue('');
    await expect(page.locator('#email')).toHaveValue('');
    await expect(page.locator('#date')).toHaveValue('');
    await expect(page.locator('#guests')).toHaveValue('');
    await expect(page.locator('#time')).toBeDisabled();
  });

  test('TC-02: rejects an empty submission and moves focus to the first invalid field', async ({ page }) => {
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    const message = page.locator('#formMsg');
    await expect(message).toHaveText('Please fill in every field before confirming.');
    await expect(page.locator('#confirmation')).toBeHidden();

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
      time: VALID_BOOKING.time,
      guests: VALID_BOOKING.guests,
    });
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    const message = page.locator('#formMsg');
    await expect(message).toHaveText('Please enter a valid email address.');
    await expect(page.locator('#email')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#email')).toBeFocused();

    // Correcting the value must lift the error state, not leave it stuck.
    await page.locator('#email').fill(VALID_BOOKING.email);
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    await expect(page.locator('#confirmation')).toBeVisible();
  });

  test('TC-03b: rejects other malformed email shapes', async ({ page }) => {
    const date = futureDate(7);
    const invalidEmails = ['mira@', '@example.com', 'mira@example', 'mira @example.com'];

    for (const email of invalidEmails) {
      await fillBookingForm(page, {
        name: VALID_BOOKING.name,
        email,
        date,
        time: VALID_BOOKING.time,
        guests: '2',
      });
      await page.getByRole('button', { name: 'Confirm reservation' }).click();

      await expect(
        page.locator('#formMsg'),
        `"${email}" should be rejected`
      ).toHaveText('Please enter a valid email address.');
    }
  });

  test('TC-04: rejects a booking date in the past', async ({ page }) => {
    // Fill a valid date first so the time slots exist, then move the date back.
    await fillBookingForm(page, { ...VALID_BOOKING, date: futureDate(7) });
    await page.locator('#date').fill(pastDate(1));

    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    await expect(page.locator('#formMsg')).toHaveText('Please choose a date from today onwards.');
    await expect(page.locator('#date')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#confirmation')).toBeHidden();
  });

  test('TC-04b: accepts today as the earliest valid date', async ({ page }) => {
    await fillBookingForm(page, { ...VALID_BOOKING, date: today() });
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    await expect(page.locator('#confirmation')).toBeVisible();
  });

  test('TC-04c: the date field advertises its minimum to the browser', async ({ page }) => {
    // Native pickers should grey out past dates rather than relying on JS alone.
    await expect(page.locator('#date')).toHaveAttribute('min', today());
  });

  test('TC-02b: a partially completed form is still rejected', async ({ page }) => {
    // Name and email only — date, time and guests left empty.
    await fillBookingForm(page, { name: VALID_BOOKING.name, email: VALID_BOOKING.email });
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    await expect(page.locator('#formMsg')).toHaveText('Please fill in every field before confirming.');
    await expect(page.locator('#date')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#time')).toHaveAttribute('aria-invalid', 'true');
  });

  test('TC-02c: whitespace alone does not count as a name', async ({ page }) => {
    await fillBookingForm(page, {
      name: '   ',
      email: VALID_BOOKING.email,
      date: futureDate(7),
      time: VALID_BOOKING.time,
      guests: '2',
    });
    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    await expect(page.locator('#formMsg')).toHaveText('Please fill in every field before confirming.');
  });

  test('TC-01b: form fields carry name attributes for server submission', async ({ page }) => {
    // Values are handled in JS today, but a form whose inputs have no name
    // attribute silently sends nothing the day it is wired to a back end.
    for (const field of ['name', 'email', 'date', 'time', 'guests']) {
      await expect(page.locator(`#${field}`)).toHaveAttribute('name', field);
    }
  });
});

/**
 * Time slots — TC-11 of QA-TEST-PLAN.md
 *
 * Slots are derived from the opening hours of whichever weekday the guest
 * picks, with the last seating an hour before closing. Sunday's shorter day
 * is the case most likely to be got wrong, so it is tested explicitly.
 */
test.describe('Booking time slots', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE_URL);
  });

  const slotValues = (page) =>
    page.locator('#time option').evaluateAll((options) =>
      options.map((o) => o.value).filter(Boolean)
    );

  test('TC-11: the time field stays disabled until a date is chosen', async ({ page }) => {
    const time = page.locator('#time');
    await expect(time).toBeDisabled();
    await expect(time).toHaveText('Pick a date first');

    await page.locator('#date').fill(futureDate(7));
    await expect(time).toBeEnabled();
  });

  test('TC-11a: weekday slots run from opening to the last seating', async ({ page }) => {
    await page.locator('#date').fill(nextDayOfWeek(3)); // Wednesday

    const slots = await slotValues(page);
    expect(slots).toHaveLength(OPENING_HOURS.weekday.slots);
    expect(slots[0]).toBe(OPENING_HOURS.weekday.open);
    expect(slots[slots.length - 1]).toBe(OPENING_HOURS.weekday.lastSeating);
  });

  test('TC-11b: Sunday offers a shorter list, matching the shorter day', async ({ page }) => {
    await page.locator('#date').fill(nextDayOfWeek(0)); // Sunday

    const slots = await slotValues(page);
    expect(slots).toHaveLength(OPENING_HOURS.sunday.slots);
    expect(slots[0]).toBe(OPENING_HOURS.sunday.open);
    expect(slots[slots.length - 1]).toBe(OPENING_HOURS.sunday.lastSeating);

    // The café shuts at 15:00, so nothing may be bookable at or after it.
    expect(slots).not.toContain('15:00');
    expect(slots).not.toContain('14:30');
  });

  test('TC-11c: Saturday opens an hour later than the working week', async ({ page }) => {
    await page.locator('#date').fill(nextDayOfWeek(6)); // Saturday

    const slots = await slotValues(page);
    expect(slots).toHaveLength(OPENING_HOURS.saturday.slots);
    expect(slots[0]).toBe(OPENING_HOURS.saturday.open);
    expect(slots).not.toContain('07:30'); // a weekday-only slot
  });

  test('TC-11d: switching to a shorter day drops a time that no longer exists', async ({ page }) => {
    // 16:00 is bookable midweek but falls after Sunday's last seating.
    await page.locator('#date').fill(nextDayOfWeek(3));
    await page.locator('#time').selectOption('16:00');
    await expect(page.locator('#time')).toHaveValue('16:00');

    await page.locator('#date').fill(nextDayOfWeek(0));

    // The stale choice must not survive into a day that cannot honour it.
    await expect(page.locator('#time')).not.toHaveValue('16:00');
  });

  test('TC-11e: a time outside the chosen day\'s hours is rejected on submit', async ({ page }) => {
    await fillBookingForm(page, {
      name: VALID_BOOKING.name,
      email: VALID_BOOKING.email,
      date: nextDayOfWeek(0), // Sunday
      guests: '2',
    });

    // Inject a slot the day does not offer, mimicking a tampered or stale form.
    await page.locator('#time').evaluate((select) => {
      select.append(new Option('16:00', '16:00'));
      select.value = '16:00';
    });

    await page.getByRole('button', { name: 'Confirm reservation' }).click();

    await expect(page.locator('#formMsg'))
      .toHaveText('That time is outside our hours for the date you picked.');
    await expect(page.locator('#confirmation')).toBeHidden();
  });
});

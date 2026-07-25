const path = require('path');
const { pathToFileURL } = require('url');

/**
 * The site is a static single-file build, so tests load it from disk.
 * No dev server, no build step — one `npm install` and the suite runs.
 */
const PAGE_URL = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;

/**
 * Format a Date as the YYYY-MM-DD string an <input type="date"> expects.
 * Built from local components on purpose: toISOString() converts to UTC and
 * would report the wrong day either side of midnight depending on the offset.
 */
function toInputDate(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A date N days from today — used for valid booking data. */
function futureDate(daysAhead = 7) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return toInputDate(d);
}

/** A date N days before today — used for boundary testing (TC-04). */
function pastDate(daysAgo = 1) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return toInputDate(d);
}

function today() {
  return toInputDate(new Date());
}

/**
 * The next upcoming date falling on a given weekday (0 = Sunday).
 * Computed relative to today so the suite never expires — a hard-coded
 * future date silently becomes a past date and starts failing validation.
 */
function nextDayOfWeek(weekday) {
  const d = new Date();
  do {
    d.setDate(d.getDate() + 1);
  } while (d.getDay() !== weekday);
  return toInputDate(d);
}

/**
 * Opening hours, mirroring the table in index.html. Duplicated here so the
 * tests state their own expectations rather than reading them from the code
 * under test — if the page's hours drift, these assertions catch it.
 */
const OPENING_HOURS = {
  sunday: { open: '09:00', close: '15:00', slots: 11, lastSeating: '14:00' },
  saturday: { open: '08:30', close: '17:00', slots: 16, lastSeating: '16:00' },
  weekday: { open: '07:30', close: '17:00', slots: 18, lastSeating: '16:00' },
};

/**
 * Breakpoints taken from the stylesheet, not from a generic device list:
 *   560px — the nav status badge is dropped
 *   760px — mobile navigation toggle appears
 *   820px — hero, about and booking grids collapse to a single column
 * Each is tested on both sides of the boundary.
 */
const VIEWPORTS = [
  { name: 'mobile-320', width: 320, height: 640 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-559', width: 559, height: 900 },
  { name: 'tablet-640', width: 640, height: 900 },
  { name: 'mobile-759', width: 759, height: 900 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'tablet-820', width: 820, height: 1180 },
  { name: 'desktop-1024', width: 1024, height: 800 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

/** Menu categories and how many items each holds. */
const MENU_CATEGORIES = {
  all: 10,
  coffee: 4,
  food: 3,
  cold: 3,
};

/**
 * Valid booking data. 12:00 is a bookable slot on every day of the week,
 * including the shorter Sunday hours, so it suits any date.
 */
const VALID_BOOKING = {
  name: 'Mira Okonkwo',
  email: 'mira.okonkwo@example.com',
  time: '12:00',
  guests: '2',
};

/**
 * Fill the booking form. Pass null for a field to leave it untouched.
 * Date is set before time on purpose: the time options are rebuilt from the
 * chosen date's opening hours, so the order is part of the contract.
 */
async function fillBookingForm(page, { name, email, date, time, guests } = {}) {
  if (name !== null && name !== undefined) await page.locator('#name').fill(name);
  if (email !== null && email !== undefined) await page.locator('#email').fill(email);
  if (date !== null && date !== undefined) {
    await page.locator('#date').fill(date);
    await page.locator('#time').waitFor({ state: 'attached' });
  }
  if (time !== null && time !== undefined) await page.locator('#time').selectOption(time);
  if (guests !== null && guests !== undefined) await page.locator('#guests').selectOption(guests);
}

module.exports = {
  PAGE_URL,
  VIEWPORTS,
  VALID_BOOKING,
  MENU_CATEGORIES,
  OPENING_HOURS,
  fillBookingForm,
  futureDate,
  nextDayOfWeek,
  pastDate,
  today,
  toInputDate,
};

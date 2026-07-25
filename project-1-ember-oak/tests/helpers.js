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
 * Breakpoints taken from the stylesheet, not from a generic device list:
 *   760px — mobile navigation toggle appears
 *   820px — hero, about and booking grids collapse to a single column
 * Each is tested on both sides of the boundary.
 */
const VIEWPORTS = [
  { name: 'mobile-320', width: 320, height: 640 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-759', width: 759, height: 900 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'tablet-820', width: 820, height: 1180 },
  { name: 'desktop-1024', width: 1024, height: 800 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

/** Valid booking data used by the happy-path tests. */
const VALID_BOOKING = {
  name: 'Mira Okonkwo',
  email: 'mira.okonkwo@example.com',
  guests: '2',
};

/** Fill the booking form. Pass null for a field to leave it untouched. */
async function fillBookingForm(page, { name, email, date, guests } = {}) {
  if (name !== null && name !== undefined) await page.locator('#name').fill(name);
  if (email !== null && email !== undefined) await page.locator('#email').fill(email);
  if (date !== null && date !== undefined) await page.locator('#date').fill(date);
  if (guests !== null && guests !== undefined) await page.locator('#guests').selectOption(guests);
}

module.exports = {
  PAGE_URL,
  VIEWPORTS,
  VALID_BOOKING,
  fillBookingForm,
  futureDate,
  pastDate,
  today,
  toInputDate,
};

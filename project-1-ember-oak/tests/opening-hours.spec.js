const { test, expect } = require('@playwright/test');
const { PAGE_URL } = require('./helpers');

/**
 * Trading status — TC-08 of QA-TEST-PLAN.md
 *
 * The "Open now / Closed" state is computed from the opening hours table, so
 * its correctness depends entirely on what time it is. Rather than skipping
 * the boundaries or waiting for the right hour to come round, every case
 * installs a fixed clock with page.clock and asserts against it.
 *
 * Reference dates: 2026-07-27 is a Monday, 2026-08-01 a Saturday,
 * 2026-08-02 a Sunday.
 *
 * Note the badge is asserted by attribute, not by visibility: it is dropped
 * from the header below 560px, and these tests also run on mobile projects.
 */
test.describe('Opening status', () => {
  /** Load the page as if it were exactly this moment. */
  const visitAt = async (page, isoLocalTime) => {
    await page.clock.install({ time: new Date(isoLocalTime) });
    await page.goto(PAGE_URL);
  };

  test('TC-08: reports open during weekday trading hours', async ({ page }) => {
    await visitAt(page, '2026-07-27T10:00:00'); // Monday mid-morning

    await expect(page.locator('#statusBadge')).toHaveAttribute('data-state', 'open');
    await expect(page.locator('#hoursStatus')).toHaveAttribute('data-state', 'open');
    await expect(page.locator('#hoursStatusLabel')).toHaveText('Open now');
    await expect(page.locator('#hoursStatusDetail')).toHaveText('until 17:00');
  });

  test('TC-08a: reports closed before opening, pointing at today', async ({ page }) => {
    await visitAt(page, '2026-07-27T06:00:00'); // Monday, before 07:30

    await expect(page.locator('#hoursStatus')).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('#hoursStatusLabel')).toHaveText('Closed');
    await expect(page.locator('#hoursStatusDetail')).toHaveText('opens today at 07:30');
  });

  test('TC-08b: reports closed after closing, pointing at tomorrow', async ({ page }) => {
    await visitAt(page, '2026-07-27T18:00:00'); // Monday evening

    await expect(page.locator('#hoursStatus')).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('#hoursStatusDetail')).toHaveText('opens tomorrow at 07:30');
  });

  test('TC-08c: opens exactly on the opening minute', async ({ page }) => {
    await visitAt(page, '2026-07-27T07:30:00');

    // The boundary belongs to the open side: 07:30 is trading, not closed.
    await expect(page.locator('#hoursStatus')).toHaveAttribute('data-state', 'open');
  });

  test('TC-08d: is already closed on the closing minute', async ({ page }) => {
    await visitAt(page, '2026-07-27T17:00:00');

    // The other boundary is exclusive — you cannot be served at closing time.
    await expect(page.locator('#hoursStatus')).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('#hoursStatusDetail')).toHaveText('opens tomorrow at 07:30');
  });

  test('TC-08e: honours the shorter Sunday hours', async ({ page }) => {
    await visitAt(page, '2026-08-02T14:00:00'); // Sunday afternoon

    await expect(page.locator('#hoursStatus')).toHaveAttribute('data-state', 'open');
    await expect(page.locator('#hoursStatusDetail')).toHaveText('until 15:00');
  });

  test('TC-08f: Sunday afternoon closure points at Monday hours', async ({ page }) => {
    await visitAt(page, '2026-08-02T16:00:00'); // Sunday, after 15:00

    await expect(page.locator('#hoursStatus')).toHaveAttribute('data-state', 'closed');
    // Monday opens at 07:30, not at Sunday's 09:00.
    await expect(page.locator('#hoursStatusDetail')).toHaveText('opens tomorrow at 07:30');
  });

  test('TC-08g: Saturday opens an hour later than the working week', async ({ page }) => {
    await visitAt(page, '2026-08-01T08:00:00'); // Saturday, before 08:30

    await expect(page.locator('#hoursStatus')).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('#hoursStatusDetail')).toHaveText('opens today at 08:30');
  });

  test('TC-08h: highlights the hours row covering today', async ({ page }) => {
    await visitAt(page, '2026-08-02T10:00:00'); // Sunday

    await expect(page.locator('#hoursList dt[data-today]')).toHaveText('Sunday');
    await expect(page.locator('#hoursList dt[data-today]')).toHaveCount(1);
  });

  test('TC-08i: the status flips while the page is left open', async ({ page }) => {
    await visitAt(page, '2026-07-27T16:55:00'); // five minutes before closing
    await expect(page.locator('#hoursStatus')).toHaveAttribute('data-state', 'open');

    // A phone left on the counter should not still claim the café is open.
    await page.clock.fastForward('10:00'); // ten minutes

    await expect(page.locator('#hoursStatus')).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('#statusBadge')).toHaveAttribute('data-state', 'closed');
  });
});

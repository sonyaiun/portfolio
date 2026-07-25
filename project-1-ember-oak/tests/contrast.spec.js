const { test, expect } = require('@playwright/test');
const { PAGE_URL, VALID_BOOKING, fillBookingForm, futureDate } = require('./helpers');

/**
 * Colour contrast — TC-13 of QA-TEST-PLAN.md
 *
 * Added after a review found the "Book another table" button rendering in the
 * cream it inherits from the dark section, on the parchment confirmation card
 * — legible in the markup, invisible on screen. Every other test passed: the
 * button was present, labelled, focusable and clickable. Contrast is a gap
 * that behavioural assertions cannot see, so it gets its own check.
 *
 * WCAG 2.1 SC 1.4.3 (AA): 4.5:1 for body text, 3:1 for large text
 * (18.66px bold or 24px regular and above).
 */

/**
 * Ratio between an element's text colour and the background behind it.
 *
 * `background` overrides the walk up the tree. Needed where the surface is a
 * gradient: getComputedStyle reports backgroundColor as transparent for those,
 * so the probe would sail past the hero and measure the body's parchment,
 * reporting 1.27:1 for text that is in fact cream on near-black. The override
 * carries the lightest point of the gradient — the worst case for the text.
 */
const CONTRAST_PROBE = ({ selector, background }) => {
  const el = document.querySelector(selector);
  if (!el) return null;

  const channels = (colour) => (colour.match(/[\d.]+/g) || []).map(Number);

  const luminance = ([r, g, b]) => {
    const channel = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  };

  // Walk up until something actually paints a background.
  const backdrop = (node) => {
    while (node && node !== document.documentElement) {
      const parts = channels(getComputedStyle(node).backgroundColor);
      const alpha = parts[3] === undefined ? 1 : parts[3];
      if (parts.length >= 3 && alpha > 0) return parts.slice(0, 3);
      node = node.parentElement;
    }
    return [255, 255, 255];
  };

  const style = getComputedStyle(el);
  const fg = channels(style.color).slice(0, 3);
  const bg = background ? channels(background).slice(0, 3) : backdrop(el);

  const lighter = Math.max(luminance(fg), luminance(bg));
  const darker = Math.min(luminance(fg), luminance(bg));

  return {
    ratio: (lighter + 0.05) / (darker + 0.05),
    fontSize: parseFloat(style.fontSize),
    fontWeight: Number(style.fontWeight) || 400,
  };
};

/** The threshold that applies to a given size and weight. */
const thresholdFor = ({ fontSize, fontWeight }) => {
  const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
  return isLarge ? 3 : 4.5;
};

test.describe('Colour contrast', () => {
  // The hero sits on a gradient: rgb(85,61,31) is the ochre glow blended over
  // the espresso base, the lightest the surface behind that text ever gets.
  const HERO_BACKDROP = 'rgb(85, 61, 31)';

  const TEXT = [
    { selector: '.hero p', label: 'hero body copy', background: HERO_BACKDROP },
    { selector: '.hero .eyebrow', label: 'hero eyebrow', background: HERO_BACKDROP },
    { selector: '.section-head .eyebrow', label: 'section eyebrow on parchment' },
    { selector: '.menu-item p', label: 'menu item description' },
    { selector: '.menu-filter [aria-selected="false"]', label: 'unselected filter tab' },
    { selector: '.menu-filter [aria-selected="true"]', label: 'selected filter tab' },
    { selector: '.price', label: 'menu price' },
    // The caption inside the story panel is also a <p> in .about, and comes
    // first in the DOM — excluded here and measured separately below.
    { selector: '.about p:not(.table-caption)', label: 'story body copy' },
    // On a gradient, so measured against the scrim behind the caption.
    { selector: '.table-caption', label: 'story panel caption', background: 'rgb(18, 16, 12)' },
    { selector: '.stat b', label: 'statistic figure' },
    { selector: '.stat span', label: 'statistic caption' },
    { selector: '.hours dt', label: 'opening hours day' },
    { selector: '.hours-status span', label: 'opening status detail' },
    { selector: '.field-hint', label: 'form field hint' },
    { selector: '.location', label: 'address' },
    { selector: 'footer p', label: 'footer text' },
    { selector: '.footer-credit', label: 'footer credit and disclosure' },
    /* The reserve bar is translucent and floats over whichever section is
       behind it. Measured against the worst case: its ground composited over
       the lightest parchment on the page. */
    { selector: '.rb-status', label: 'reserve bar status', background: 'rgb(60, 51, 43)' },
    { selector: '.rb-go', label: 'reserve bar action', background: 'rgb(60, 51, 43)' },
  ];

  test('TC-13: body text meets the AA contrast threshold', async ({ page }) => {
    await page.goto(PAGE_URL);

    const failures = [];
    for (const { selector, label, background } of TEXT) {
      const result = await page.evaluate(CONTRAST_PROBE, { selector, background });
      expect(result, `${label} (${selector}) should exist`).not.toBeNull();

      const required = thresholdFor(result);
      if (result.ratio < required) {
        failures.push(`${label}: ${result.ratio.toFixed(2)}:1, needs ${required}:1`);
      }
    }

    expect(failures, `contrast below WCAG AA:\n${failures.join('\n')}`).toEqual([]);
  });

  test('TC-13a: the confirmation card is legible on its lighter background', async ({ page }) => {
    await page.goto(PAGE_URL);
    await fillBookingForm(page, { ...VALID_BOOKING, date: futureDate(5) });
    await page.getByRole('button', { name: 'Confirm reservation' }).click();
    await expect(page.locator('#confirmation')).toBeVisible();

    // The regression this suite was written for.
    const CARD_TEXT = [
      { selector: '#confirmation .btn', label: 'book another table button' },
      { selector: '#confirmation .lede', label: 'confirmation lede' },
      { selector: '.booking-summary dt', label: 'summary label' },
      { selector: '.booking-ref', label: 'booking reference' },
    ];

    for (const { selector, label } of CARD_TEXT) {
      const result = await page.evaluate(CONTRAST_PROBE, { selector });
      expect(result, `${label} should exist`).not.toBeNull();
      expect(
        result.ratio,
        `${label} contrast is ${result.ratio.toFixed(2)}:1`
      ).toBeGreaterThanOrEqual(thresholdFor(result));
    }
  });
});

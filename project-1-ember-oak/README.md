# Ember & Oak — landing page with QA suite

A single-page site for an independent coffee house in Peckham, South London, built and
then tested the way client work should be: a written test plan, an automated suite, and a
defect log showing what the testing actually caught.

> Ember & Oak is a fictional business created for this portfolio. The build, the test plan
> and the defects found in it are real.

![Desktop, tablet and mobile views](docs/screenshots/desktop.png)

---

## The brief

An independent café wants a site that sells the room rather than the coffee: somewhere to
check whether they're open right now, read the menu without wading through it, and book a
table without a third-party widget. It has to work on a phone in one hand, and it has to
work for customers who don't use a mouse.

## What was built

| | |
|---|---|
| **Stack** | HTML5, CSS3 (Grid, Flexbox, custom properties), vanilla JavaScript |
| **Dependencies** | None in production — one file, no framework, no build step |
| **Live trading status** | "Open now / Closed" computed from the opening hours, with the next opening time and the current day highlighted |
| **Menu filter** | Category tabs built as a proper ARIA tablist: roving tabindex, arrow-key navigation, announced result counts |
| **Booking** | Time slots derived from the chosen date's opening hours, ending an hour before close; validation with per-failure messaging and focus management; confirmation card with a booking reference |
| **Motion** | Scroll-triggered reveal and section highlighting via IntersectionObserver, suppressed under `prefers-reduced-motion` |
| **Accessibility** | Skip link, landmark structure, live regions, focus indicators that meet contrast on both light and dark sections |

### Design decisions

**Palette** — espresso, parchment and ochre, drawn from the material of the room itself
rather than from a generic hospitality template. Dark sections carry the hero and the booking
form; parchment carries the reading. Ochre exists in two weights: a mid tone for decoration
and a deeper one for text, because the mid tone does not clear AA contrast on parchment.

**Illustration** — the cup is hand-authored inline SVG, not a stock asset: three steam paths
on staggered animation delays, so the rise reads as irregular rather than mechanical.

**Ring motif** — the faint circles dividing sections are coffee-cup rings. They recur as a
divider above each section head, as a watermark behind menu items, and around the corner of
the confirmation card, which gives the page a signature that survives being screenshotted
next to a competitor's.

**Type** — Fraunces for headings, an optical-size serif with enough character to carry an
independent business; Work Sans for body copy, chosen for legibility at small sizes.

**The status badge** — the one detail that makes the site feel alive rather than printed.
It is also the hardest thing here to test, which is the point: see TC-08.

**Interaction** — the craft here is borrowed from Apple, the palette is not. A café in
Peckham styled in neutral greys and a neo-grotesque would read as a phone shop. What
transfers is the discipline: a header that condenses to frosted glass once the page moves,
an entrance where nothing arrives at the same moment as anything else, a cup that drifts
slower than the copy beside it, a single rule that travels between the menu tabs instead of
four rules blinking on and off, and buttons that give under the finger before they navigate.

**The reserve bar** — on a phone, the booking form is the bottom of a long page. A frosted
bar carries the one action the visitor came for within thumb reach, then stands down before
the booking section arrives, so it never covers the form it points at.

---

## QA

This is the part that distinguishes the project from a page that merely looks finished.

📋 **[Full test plan →](QA-TEST-PLAN.md)**

| | |
|---|---|
| **Test cases** | 15, covering booking, trading hours, menu filtering, motion, responsive layout, keyboard access, contrast and cross-browser parity |
| **Automated tests** | 84 per configuration, on Chromium, Firefox, WebKit, Mobile Chrome and Mobile Safari |
| **Executed** | 372 passed, 0 failed, 48 skipped by design |
| **Defects found** | 15 — all fixed and covered by regression tests |

### What the testing caught

Genuine defects included bookings for **dates in the past** being accepted, a **mobile menu
that stayed focusable while hidden off-screen**, and a **submitted booking form that stayed
on screen next to its own confirmation** — because the browser's `[hidden]` rule loses to any
author `display` declaration, and `form { display: grid }` was enough to defeat it.

A contrast audit found **ochre text at 2.32:1 against a 4.5:1 requirement** across prices,
eyebrows and the booking reference, and a focus indicator that cleared 3:1 on the dark
sections but not the light ones.

Full list with severities in the [defect log](QA-TEST-PLAN.md#7-defect-log).

### Testing time without waiting for it

The trading status is only correct if it is correct *at a particular moment*. Rather than
skipping the boundaries, every case installs a fixed clock: the café is checked at 07:30 to
the minute, at 17:00 to the minute, on a Sunday afternoon, and — with the clock advanced ten
minutes while the page sits open — as it closes under the visitor's nose.

### Where the tests were wrong

Two early failures were the test's fault, not the page's. WebKit keeps links and buttons out
of the tab sequence unless Full Keyboard Access is enabled, and Chromium splits a date input
into three internal tab stops. Both assertions were rewritten to verify the underlying
contract instead of one engine's habit. That reasoning is recorded in
[Observations](QA-TEST-PLAN.md#8-observations-not-defects), along with the one defect the
automated suite could not have found — a button that passed every behavioural check while
being invisible on screen.

---

## Running it

Open `index.html` in a browser — there is no build step.

To run the test suite:

```bash
npm install
npx playwright install
npm test
```

| Command | Purpose |
|---|---|
| `npm test` | Full suite, all five configurations |
| `npm run test:ui` | Interactive runner with time-travel debugging |
| `npm run test:headed` | Watch the browser work through the cases |
| `npm run test:mobile` | Mobile Chrome and Mobile Safari only |
| `npm run test:report` | Open the HTML report from the last run |
| `npm run screenshots` | Regenerate the reference screenshots |

> Run one Playwright process at a time. `npm test` clears `test-results/` on
> start, so launching it while UI mode is open deletes the traces that session
> is reading and surfaces them as `ENOENT` errors against passing tests.

## Structure

```
project-1-ember-oak/
├── index.html                    the site — markup, styles and script in one file
├── QA-TEST-PLAN.md               test plan, traceability matrix, defect log
├── playwright.config.js          five browser/device configurations
├── tests/
│   ├── helpers.js                shared fixtures, breakpoints, hours, date utilities
│   ├── booking-form.spec.js      TC-01 to TC-04, TC-11, TC-12
│   ├── opening-hours.spec.js     TC-08 — clock-controlled trading status
│   ├── menu-filter.spec.js       TC-09 — filtering and the tablist contract
│   ├── scroll-behaviour.spec.js  TC-10 — reveal and section spy
│   ├── page-chrome.spec.js       TC-14, TC-15 — header, progress, reserve bar
│   ├── responsive.spec.js        TC-05
│   ├── accessibility.spec.js     TC-06, TC-07
│   └── contrast.spec.js          TC-13
└── docs/screenshots/             reference captures at three viewports
```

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
check the hours, read the short menu, and book a table without a third-party widget. It has
to work on a phone in one hand, and it has to work for customers who don't use a mouse.

## What was built

| | |
|---|---|
| **Stack** | HTML5, CSS3 (Grid, Flexbox, custom properties), vanilla JavaScript |
| **Dependencies** | None in production — one file, no framework, no build step |
| **Layout** | CSS Grid with two breakpoints, driven by the content rather than by device presets |
| **Booking form** | Client-side validation with per-failure messaging and focus management |
| **Accessibility** | Skip link, landmark structure, visible focus states, live status region |
| **Motion** | Animated steam on the cup illustration, suppressed under `prefers-reduced-motion` |

### Design decisions

**Palette** — espresso, parchment and ochre, drawn from the material of the room itself
rather than from a generic hospitality template. Dark sections carry the hero and the booking
form; parchment carries the reading.

**Illustration** — the cup is hand-authored inline SVG, not a stock asset: three steam paths
on staggered animation delays, so the rise reads as irregular rather than mechanical.

**Ring motif** — the faint circles dividing sections are coffee-cup rings. They recur as a
divider above each section head and as a watermark behind menu items, which gives the page a
signature that survives being screenshotted next to a competitor's.

**Type** — Fraunces for headings, an optical-size serif with enough character to carry an
independent business; Work Sans for body copy, chosen for legibility at small sizes.

---

## QA

This is the part that distinguishes the project from a page that merely looks finished.

📋 **[Full test plan →](QA-TEST-PLAN.md)**

| | |
|---|---|
| **Test cases** | 7, covering the booking form, responsive layout, keyboard access and cross-browser parity |
| **Automated tests** | 33 per configuration, on Chromium, Firefox, WebKit, Mobile Chrome and Mobile Safari |
| **Executed** | 139 passed, 0 failed |
| **Defects found** | 9 — all fixed and covered by regression tests |

### What the testing caught

The first execution ran against the build as delivered and failed 16 tests. Every failure was
triaged as either a defect in the page or a wrong assumption in the test — the distinction
matters, and both kinds occurred.

Genuine defects included bookings for **dates in the past** being accepted, a **mobile menu that
stayed focusable while hidden off-screen** — so keyboard users tabbed into an invisible panel —
and a **single generic error message** for every validation failure, which left users guessing
which field was wrong. Full list with severities in the [defect log](QA-TEST-PLAN.md#7-defect-log).

Two failures were the test's fault, not the page's. WebKit keeps links and buttons out of the
tab sequence unless Full Keyboard Access is enabled, and Chromium splits a date input into three
internal tab stops. Both assertions were rewritten to verify the underlying contract instead of
one engine's habit. That reasoning is recorded in
[Observations](QA-TEST-PLAN.md#8-observations-not-defects).

The git history preserves both states: the landing page as originally built, then the QA pass
on top of it.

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
├── index.html              the site — markup, styles and script in one file
├── QA-TEST-PLAN.md         test plan, traceability matrix, defect log
├── playwright.config.js    five browser/device configurations
├── tests/
│   ├── helpers.js          shared fixtures, breakpoints, date utilities
│   ├── booking-form.spec.js    TC-01 to TC-04
│   ├── responsive.spec.js      TC-05
│   └── accessibility.spec.js   TC-06, TC-07
└── docs/screenshots/       reference captures at three viewports
```

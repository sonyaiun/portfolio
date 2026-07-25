# QA Test Plan — Ember & Oak landing page

| | |
|---|---|
| **Product** | Ember & Oak — single-page site for an independent coffee house, Peckham, London |
| **Build under test** | `index.html` (static single-file build, no server dependencies) |
| **Prepared by** | Sofiya Iun — Web Developer & QA |
| **Document version** | 3.0 |
| **Last executed** | 25 July 2026 |
| **Result** | 372 passed / 0 failed / 48 skipped by design, across 5 browser configurations |

---

## 1. Scope

### In scope

- Table booking form: validation rules, time slots, error handling, confirmation, reset
- Live trading status derived from the opening hours table
- Menu category filtering, including its keyboard and ARIA contract
- Scroll-triggered reveal and section highlighting in the navigation
- Scroll-driven page chrome: condensing header, reading progress, mobile reserve bar
- Responsive layout across the breakpoints defined in the stylesheet
- Keyboard operability and screen-reader-relevant semantics
- Colour contrast against WCAG 2.1 AA
- Cross-browser behavioural parity (Chromium, Firefox, WebKit)
- Reduced-motion preference handling

### Out of scope

- Back-end processing — the form is client-side only in this build; no reservation is persisted
- Load, security and SEO testing
- Legacy browsers (Internet Explorer, pre-2021 Safari)
- Visual pixel-comparison regression — assertions target structure, behaviour and computed style, not rendering snapshots

### Assumptions and risks

- The booking form has no server endpoint, so "success" means the confirmation state is reached correctly, not that a table was booked. When a back end is added, TC-01 must be extended to assert the network request and TC-12 to assert the reference is issued server-side rather than generated in the browser.
- Opening hours are held in one table in the script and drive three separate features. A change there moves the status badge, the highlighted row and the bookable slots at once — TC-08 and TC-11 exist to catch a change that only lands in some of them.
- Web fonts load from Google Fonts. Under `file://` execution the fallback stack renders instead; this does not affect any assertion in this plan.

---

## 2. Test environment

| Item | Detail |
|---|---|
| Host | macOS 26.5 (Apple Silicon) |
| Automation | Playwright 1.49, Node.js 24 LTS |
| Concurrency | 3 workers, 10s assertion budget — see Observation 10 |
| Execution | Page loaded from disk over `file://` — no build step or dev server |
| Test data | Generated at runtime relative to the current date, so the suite does not expire |
| Time control | `page.clock` installs a fixed clock for every time-dependent case |

### Browser and device matrix

| Configuration | Engine | Viewport | Purpose |
|---|---|---|---|
| Chromium | Blink | 1280×720 | Primary desktop reference |
| Firefox | Gecko | 1280×720 | Independent engine, differing form-control behaviour |
| WebKit | WebKit | 1280×720 | Safari parity |
| Mobile Chrome | Blink | Pixel 5, 393×851 | Touch input, device pixel ratio |
| Mobile Safari | WebKit | iPhone 13, 390×664 | iOS parity — the highest-risk configuration for a café's audience |

### Breakpoints under test

Taken from the stylesheet rather than a generic device list, and exercised on both sides of each boundary:

| Breakpoint | Behaviour |
|---|---|
| **560px** | The trading-status badge is dropped from the header |
| **760px** | Navigation collapses into a toggle-driven panel |
| **820px** | Hero, about and booking grids collapse to a single column |

Viewports exercised: 320, 375, 559, 640, 759, 768, 820, 1024, 1440 px.

### Opening hours under test

| Day | Hours | Bookable slots | Last seating |
|---|---|---|---|
| Mon – Fri | 07:30 – 17:00 | 18 | 16:00 |
| Saturday | 08:30 – 17:00 | 16 | 16:00 |
| Sunday | 09:00 – 15:00 | 11 | 14:00 |

---

## 3. Entry and exit criteria

**Entry** — build renders without console errors; all interactive elements present; test environment installed and reproducible via `npm install`.

**Exit** — every test case executed on all five configurations; zero Critical or Major defects open; any remaining Minor defect explicitly accepted and recorded; full suite green on a clean checkout.

## 4. Defect severity

| Severity | Definition | Response |
|---|---|---|
| **Critical** | Core booking journey unusable; data loss | Blocks release |
| **Major** | Feature produces an incorrect result, or a user group is blocked | Blocks release |
| **Moderate** | Feature works but violates an accessibility or usability standard | Fix before release |
| **Minor** | Cosmetic, or a latent issue with no current user impact | Fix or accept with a note |

---

## 5. Test cases

### TC-01 — Booking form accepts a valid reservation

| | |
|---|---|
| **Priority** | Critical |
| **Type** | Automated |
| **Preconditions** | Page loaded, booking form visible, all fields empty |
| **Test data** | Name `Mira Okonkwo`, email `mira.okonkwo@example.com`, date = today + 7 days, time `12:00`, guests `2` |

**Steps**

1. Complete every field with the test data above.
2. Activate **Confirm reservation**.

**Expected result**

- The form is replaced by a confirmation card — not left on screen beneath a success message, where the guest could submit a second time.
- The card repeats the name, email, formatted date with time, and party size.

**Automated coverage** — `booking-form.spec.js` → TC-01, TC-01b

---

### TC-02 — Empty and partial submissions are rejected

| | |
|---|---|
| **Priority** | Critical |
| **Type** | Automated |
| **Preconditions** | Page loaded; form carries `novalidate`, so all validation is the site's own JavaScript |
| **Test data** | (a) all fields empty; (b) name and email only; (c) name `"   "` (whitespace) |

**Steps**

1. Leave the form in state (a), (b) or (c).
2. Activate **Confirm reservation**.

**Expected result**

- Submission is blocked; no confirmation card appears.
- Message reads *"Please fill in every field before confirming."*
- Every incomplete field carries `aria-invalid="true"`.
- Focus moves to the first incomplete field.
- Whitespace alone does not satisfy the name requirement.

**Automated coverage** — `booking-form.spec.js` → TC-02, TC-02b, TC-02c

---

### TC-03 — Malformed email addresses are rejected and recoverable

| | |
|---|---|
| **Priority** | Major |
| **Type** | Automated |
| **Test data** | `mira.okonkwo.example.com`, `mira@`, `@example.com`, `mira@example`, `mira @example.com` |

**Steps**

1. Complete the form using a malformed address and submit.
2. Replace the address with a valid one and submit again.

**Expected result**

- Step 1: message reads *"Please enter a valid email address."*; the email field is marked `aria-invalid="true"` and receives focus.
- Step 2: the booking succeeds — the error does not stick after correction.

**Automated coverage** — `booking-form.spec.js` → TC-03, TC-03b

---

### TC-04 — Booking date boundary

| | |
|---|---|
| **Priority** | Major |
| **Type** | Automated |
| **Test data** | Yesterday (invalid), today (valid boundary) |

**Steps**

1. Submit with yesterday's date.
2. Submit with today's date.
3. Inspect the date field's `min` attribute.

**Expected result**

- Step 1: rejected with *"Please choose a date from today onwards."*; field marked invalid.
- Step 2: accepted — today is the earliest valid booking, not the first rejected one.
- Step 3: `min` equals today's date, so native date pickers grey out past dates rather than depending on JavaScript alone.

**Automated coverage** — `booking-form.spec.js` → TC-04, TC-04b, TC-04c

---

### TC-05 — Responsive layout

| | |
|---|---|
| **Priority** | Critical |
| **Type** | Automated |

**Steps**

1. Load the page at each viewport in the breakpoint list.
2. At each width, compare document scroll width against client width.
3. Below 760px, open the navigation panel, follow a link, confirm it closes.
4. Measure the rendered size of the menu toggle, filter tabs, submit button and primary call to action.
5. Confirm the booking form's paired fields stack rather than sit side by side.
6. Check the status badge either side of 560px.

**Expected result**

- No horizontal scrolling at any width.
- Above 760px: navigation links visible, toggle hidden. Below: the reverse, with the panel closed on load and `aria-expanded="false"`.
- Booking and about grids report a single column below 820px, two above.
- Interactive controls measure at least 24×24 CSS pixels (WCAG 2.2 SC 2.5.8, AA).
- The badge is present at 640px and dropped at 375px, with the same status still spelled out in the Visit section.

**Automated coverage** — `responsive.spec.js` → TC-05, TC-05a–TC-05f

---

### TC-06 — Keyboard operability and semantics

| | |
|---|---|
| **Priority** | Major |
| **Type** | Automated |
| **Preconditions** | Mouse not used at any point |

**Steps**

1. Inspect the first focusable element in the document.
2. Tab through the booking form and note the order in which controls receive focus.
3. Complete and submit a reservation using only the keyboard.
4. Inspect the focus indicator on a focused field.
5. Below 760px, inspect the closed navigation panel.
6. Inspect the status message element and the labelling of every control.
7. Submit a booking and observe where focus lands.

**Expected result**

- A skip link precedes all other controls, is parked off-screen, and moves into view when focused.
- Form controls receive focus in document order; the submit button follows the last field. The time field is unreachable until a date exists, which is intended.
- A reservation can be completed end to end without a pointing device.
- Focused elements carry a visible outline that meets 3:1 against whichever surface it sits on.
- The closed navigation panel is not focusable.
- The status message is a live region; every control has an associated `<label>`; the page exposes `main`, `navigation` and `contentinfo` landmarks and exactly one `h1`.
- After submission focus moves to the confirmation card, rather than being stranded on a control that no longer exists.

**Automated coverage** — `accessibility.spec.js` → TC-06, TC-06a–TC-06h

---

### TC-07 — Cross-browser parity and reduced motion

| | |
|---|---|
| **Priority** | Major |
| **Type** | Automated |

**Steps**

1. Run the complete suite on all five configurations.
2. Load the page with `prefers-reduced-motion: reduce` and inspect the steam animation and scroll behaviour.
3. Repeat with `prefers-reduced-motion: no-preference`.

**Expected result**

- Identical behavioural results on all five configurations.
- Under reduced motion: animation duration collapses to near zero, smooth scrolling reverts to `auto`, and scroll-revealed content is shown immediately rather than waiting for a scroll.
- With motion allowed: the steam animation runs at its full 4-second cycle.

**Automated coverage** — `accessibility.spec.js` → TC-07, TC-07a; `scroll-behaviour.spec.js` → TC-10b; plus the full suite executing on every project

---

### TC-08 — Live trading status

| | |
|---|---|
| **Priority** | Major |
| **Type** | Automated |
| **Preconditions** | A fixed clock installed before navigation via `page.clock` |
| **Test data** | Monday 06:00 / 07:30 / 10:00 / 16:55 / 17:00 / 18:00; Saturday 08:00; Sunday 14:00 / 16:00 |

**Steps**

1. Load the page as if it were each moment above.
2. Read the header badge and the status line in the Visit section.
3. In one case, advance the clock ten minutes past closing without reloading.

**Expected result**

- Trading hours report *Open now* with the closing time; outside them, *Closed* with the next opening.
- Opening time is inclusive (07:30 is open), closing time is exclusive (17:00 is closed) — a guest cannot be told to arrive as the door locks.
- Sunday's shorter hours are honoured, and a Sunday evening points at Monday's 07:30 rather than Sunday's 09:00.
- The row of the hours list covering today is highlighted, and only that row.
- The status flips on its own while the page is left open.

**Automated coverage** — `opening-hours.spec.js` → TC-08, TC-08a–TC-08i

---

### TC-09 — Menu filtering

| | |
|---|---|
| **Priority** | Moderate |
| **Type** | Automated |
| **Preconditions** | Menu holds 10 items: 4 coffee, 3 food, 3 cold |

**Steps**

1. Inspect the default state.
2. Select each category in turn and count the visible items.
3. Inspect `aria-selected`, the panel's `aria-labelledby` and the live count.
4. Drive the filter with the arrow keys, Home and End.
5. Inspect the tab indexes across the group.

**Expected result**

- All ten items show by default with *Everything* selected.
- Each category shows only its own items; nothing leaks between categories.
- Hidden items leave the accessibility tree, not merely the layout — otherwise a screen reader still announces a menu of ten.
- Selection state and the panel's label follow the active tab; the count is announced politely.
- Arrow keys move selection and focus, wrapping at both ends; Home and End jump to the first and last tab.
- The group is a single tab stop (roving tabindex), not four.

**Automated coverage** — `menu-filter.spec.js` → TC-09, TC-09a–TC-09i

---

### TC-10 — Scroll reveal and section spy

| | |
|---|---|
| **Priority** | Moderate |
| **Type** | Automated |

**Steps**

1. Load the page and inspect content below the fold before scrolling.
2. Scroll it into view.
3. Scroll past it and back to the top.
4. Reload with reduced motion active.
5. Scroll to each section and read the navigation.

**Expected result**

- Below-fold content starts unrevealed and gains its revealed state when scrolled to, ending fully opaque and untransformed.
- Revealed content stays revealed — re-hiding on the way back up is disorienting.
- Under reduced motion everything is revealed on load; content never depends on an animation to become readable.
- The navigation link for the section being read carries `aria-current="true"`, and exactly one link does at a time.

**Automated coverage** — `scroll-behaviour.spec.js` → TC-10, TC-10a–TC-10e

---

### TC-11 — Booking time slots

| | |
|---|---|
| **Priority** | Major |
| **Type** | Automated |
| **Preconditions** | Dates computed relative to today so the case never expires |

**Steps**

1. Inspect the time field before a date is chosen.
2. Choose a weekday, a Saturday and a Sunday in turn, reading the slot list each time.
3. Choose 16:00 midweek, then switch the date to a Sunday.
4. Inject a slot the chosen day does not offer and submit.

**Expected result**

- The time field is disabled until a date exists, and reads *Pick a date first*.
- Slot lists match the hours table: 18 midweek from 07:30, 16 on Saturday from 08:30, 11 on Sunday from 09:00, each ending an hour before closing.
- Nothing at or after closing time is ever offered.
- A time that the newly chosen day cannot honour is dropped rather than silently carried over.
- A time outside the day's hours is rejected on submit with *"That time is outside our hours for the date you picked."*

**Automated coverage** — `booking-form.spec.js` → TC-11, TC-11a–TC-11e

---

### TC-12 — Confirmation and reset

| | |
|---|---|
| **Priority** | Major |
| **Type** | Automated |

**Steps**

1. Complete a valid booking.
2. Inspect the reference issued.
3. Activate **Book another table** and inspect the form.

**Expected result**

- The reference matches `EO-XXXXX` and excludes characters that are confused when read aloud (0/O, 1/I) — staff read these over the counter.
- Returning to the form clears every field and returns the time select to its disabled state, so the next guest starts clean.

**Automated coverage** — `booking-form.spec.js` → TC-12, TC-12b

---

### TC-13 — Colour contrast

| | |
|---|---|
| **Priority** | Moderate |
| **Type** | Automated |
| **Preconditions** | Both the default page and the confirmation state |

**Steps**

1. For each key text element, compute the ratio between its colour and the surface behind it.
2. Apply the threshold for the element's size and weight: 4.5:1 for body text, 3:1 for large text (WCAG 2.1 SC 1.4.3, AA).
3. Repeat for the confirmation card, whose lighter background inverts the palette.

**Expected result**

- Every measured element clears its threshold.

**Note on gradients** — `getComputedStyle` reports `backgroundColor` as transparent for a gradient surface, so a naive probe walks past the hero and measures the body's parchment, reporting 1.27:1 for text that is in fact cream on near-black. Elements over gradients are therefore measured against an explicit colour: the lightest point of that gradient, which is the worst case for the text.

**Automated coverage** — `contrast.spec.js` → TC-13, TC-13a

---

### TC-14 — Mobile reserve bar

| | |
|---|---|
| **Priority** | Moderate |
| **Type** | Automated |
| **Preconditions** | Viewport below 760px |

**Steps**

1. Load the page and inspect the bar before scrolling.
2. Scroll past the hero.
3. Continue to the booking section and measure the bar against the submit button.
4. Inspect the bar's computed visibility while it is parked.
5. Repeat at a desktop width.

**Expected result**

- Hidden at the top of the page — the hero already carries the call to action, so a second one would be noise.
- Appears once the hero is behind the visitor.
- Stands down before the booking section arrives; it must never cover the form it points at.
- While parked it is `visibility: hidden`, so it leaves the tab order rather than sitting focusable off-screen — the lesson from DEF-02.
- Reports the same trading status as the header badge and the Visit section.
- Not rendered at all above 760px, where the header is always in view.

**Automated coverage** — `page-chrome.spec.js` → TC-14, TC-14a–TC-14e

---

### TC-15 — Header condensation and reading progress

| | |
|---|---|
| **Priority** | Minor |
| **Type** | Automated |

**Steps**

1. Inspect the header at the top of the page, after scrolling, and on return to the top.
2. Measure the header's height in both states.
3. Read the progress rule's horizontal scale at the top, at the bottom, and back at the top.

**Expected result**

- The header condenses once the page has moved and expands again at the top, rather than sticking in its scrolled state.
- The condensed header is measurably shorter.
- Progress tracks position through the document: effectively zero at the top, above 0.97 at the bottom.
- The progress rule is `aria-hidden` — it is a decorative echo of the scrollbar, not information.

**Automated coverage** — `page-chrome.spec.js` → TC-15, TC-15a–TC-15c

---

## 6. Traceability

| Test case | Spec file | Tests |
|---|---|---|
| TC-01 | `booking-form.spec.js` | TC-01, TC-01b |
| TC-02 | `booking-form.spec.js` | TC-02, TC-02b, TC-02c |
| TC-03 | `booking-form.spec.js` | TC-03, TC-03b |
| TC-04 | `booking-form.spec.js` | TC-04, TC-04b, TC-04c |
| TC-05 | `responsive.spec.js` | TC-05 (×9 viewports), TC-05a–TC-05f |
| TC-06 | `accessibility.spec.js` | TC-06, TC-06a–TC-06h |
| TC-07 | `accessibility.spec.js`, `scroll-behaviour.spec.js` | TC-07, TC-07a, TC-10b + all projects |
| TC-08 | `opening-hours.spec.js` | TC-08, TC-08a–TC-08i |
| TC-09 | `menu-filter.spec.js`, `page-chrome.spec.js` | TC-09, TC-09a–TC-09j |
| TC-10 | `scroll-behaviour.spec.js` | TC-10, TC-10a–TC-10e |
| TC-11 | `booking-form.spec.js` | TC-11, TC-11a–TC-11e |
| TC-12 | `booking-form.spec.js` | TC-12, TC-12b |
| TC-13 | `contrast.spec.js` | TC-13, TC-13a |
| TC-14 | `page-chrome.spec.js` | TC-14, TC-14a–TC-14e |
| TC-15 | `page-chrome.spec.js` | TC-15, TC-15a–TC-15c |

**Run totals:** 84 tests × 5 configurations = 420 defined, 372 executed and passed, 48 skipped by design.

The skips are the viewport sweep, the section-spy cases and the reserve-bar cases on the two mobile device projects. Those projects exist to exercise real device metrics, and resizing their viewport from inside a test would defeat that purpose; the section-spy cases need navigation links that live inside the closed mobile panel. Both run on the three desktop engines instead.

---

## 7. Defect log

### First execution — against the build as delivered

Sixteen tests failed on the first run. Every failure was triaged as either a defect in the page or a wrong assumption in the test; both kinds occurred, and the distinction is recorded rather than quietly resolved.

| ID | Severity | Finding | Status |
|---|---|---|---|
| **DEF-01** | Major | Bookings for past dates were accepted. Submitting yesterday's date produced a confirmation. No `min` attribute on the date field and no date check in JavaScript. | Fixed |
| **DEF-02** | Major | The closed mobile navigation panel was moved off-screen with `transform: translateX(100%)` but remained focusable. Keyboard users tabbed into a menu they could not see. | Fixed |
| **DEF-03** | Moderate | The status message was not a live region. Screen-reader users received no announcement of either the error or the booking confirmation. WCAG 2.1 SC 4.1.3. | Fixed |
| **DEF-04** | Moderate | A single generic error was shown for every failure mode, so the user was not told which field was wrong. No `aria-invalid`, and focus stayed on the submit button. WCAG 2.1 SC 3.3.1. | Fixed |
| **DEF-05** | Moderate | No skip link. Keyboard users had to traverse the whole navigation on every visit to reach content. | Fixed |
| **DEF-06** | Minor | The mobile menu toggle rendered at 22.5×22.5 px, below the 24×24 px floor in WCAG 2.2 SC 2.5.8 (AA). | Fixed |
| **DEF-07** | Minor | The mobile navigation panel was offset by a hard-coded `top: 64px` while the header rendered taller, so the panel overlapped the header. | Fixed |
| **DEF-08** | Minor | No `<main>` landmark; sections sat directly in `<body>`. | Fixed |
| **DEF-09** | Minor | Form inputs had `id` but no `name` attribute — the form would silently post nothing the day it is wired to a back end. | Fixed |

### Second execution — after the feature build

| ID | Severity | Finding | Status |
|---|---|---|---|
| **DEF-10** | Major | The `hidden` attribute had no effect on the booking form: the browser's `[hidden] { display: none }` loses to any author display rule, and `form { display: grid }` was enough to leave the submitted form on screen beside its own confirmation. Guarded with an explicit `[hidden] { display: none !important }`. | Fixed |
| **DEF-11** | Moderate | Ochre text on the parchment sections measured 2.32:1 against a 4.5:1 requirement — section eyebrows, menu prices, statistic figures and the booking reference were all affected. A deeper tone was introduced for ochre *text* on light surfaces, clearing 4.7:1; the mid tone stays for decoration, where contrast rules do not apply. WCAG 2.1 SC 1.4.3. | Fixed |
| **DEF-12** | Moderate | The **Book another table** button inherited the cream text colour it uses on dark sections and rendered near-invisible on the parchment confirmation card. Found by looking at the page, not by the suite: every behavioural test passed, because the button was present, labelled, focusable and clickable. TC-13 was written afterwards to close the gap. | Fixed |
| **DEF-13** | Minor | The focus indicator was a mid-ochre outline that cleared 3:1 on the dark sections but not on the parchment ones. No single mid tone can satisfy both, so the outline now flips with the surface it appears on. WCAG 2.1 SC 1.4.11. | Fixed |

### Third execution — after the Story panel was illustrated

| ID | Severity | Finding | Status |
|---|---|---|---|
| **DEF-14** | Moderate | The caption on the story panel rendered at 2.32:1 — dark brown on a near-black surface. `.about p` (one class, one type) outranks `.table-caption` (one class), so the section's body-copy colour won and the caption was never the colour it was written to be. Caught by TC-13 on its first run against the new panel; a reviewer had already looked at the same screenshot and put the dimness down to the small type size. | Fixed |

### Fourth execution — after the interaction-design pass

| ID | Severity | Finding | Status |
|---|---|---|---|
| **DEF-15** | Minor | The menu filter's sliding indicator was measured from the tabs on first paint and never re-measured, so it sat 12px narrower than the tab it belonged to until something forced a resize. The cause is the web font arriving after first paint and changing the tab widths underneath it. `document.fonts.ready` is not a fix on its own — it can resolve before a stylesheet-imported face has been requested at all. Replaced with a `ResizeObserver` on the tabs, which catches the font swap, browser zoom and viewport changes alike. | Fixed |

### Fixes applied

All fixes were confined to markup, semantics, validation logic and the contrast of existing colours. The design language — palette family, typography, illustration, ring-motif dividers — is unchanged.

Re-execution after the fixes: **329 passed, 0 failed** across all five configurations.

---

## 8. Observations (not defects)

Recorded because they shape how the results should be read, and because each cost investigation time worth documenting.

1. **WebKit keeps links and buttons out of the tab sequence** unless macOS Full Keyboard Access is enabled. Tab-based assertions on the skip link and the submit button failed on WebKit and Mobile Safari while passing on Blink and Gecko. This is browser configuration, not a page defect, so those assertions were rewritten to verify the underlying contract — document order, focusability and off-screen positioning — which holds on every engine. Testing the contract rather than one engine's habit is what makes the suite portable.

2. **`<input type="date">` is not a single tab stop in Chromium**, which splits it into day, month and year segments. A test assuming one Tab press per control passes on Firefox and fails on Chromium. The tab-order test now walks forward and asserts that controls are *encountered in order*, rather than counting keystrokes.

3. **Date handling must use local components, not `toISOString()`**, which converts to UTC and reports the wrong day either side of midnight depending on the visitor's offset. This applies to both the page and the test helpers; getting it wrong produces a suite that fails for a few hours each night.

4. **A transition makes a computed style a moving target.** The reveal test read `opacity` immediately after the class landed and caught the element mid-fade at 0.17. Reading once is a race; the assertion now polls until the transition settles.

5. **Automated tests do not see the page.** DEF-12 passed every behavioural check while being invisible on screen. Contrast checking (TC-13) closes part of that gap, but not all of it — layout, hierarchy and legibility still need eyes on the build, and this plan assumes both.

6. **Two Playwright processes fight over one output directory.** Running `npm test` while UI mode is open clears `test-results/` and makes the open session report `ENOENT` against tests that actually passed. Run one at a time.

7. **A specific selector is not always a winning one.** DEF-14 was a class selector losing to a class-plus-type selector written earlier in the file. Worth remembering when a colour "does not apply": check specificity before checking the value.

8. **Anything measured from rendered text must be re-measured.** DEF-15 came from taking a measurement once, at a moment when the type had not finished loading. Layout that depends on text metrics needs an observer, not a one-off read at startup.

9. **`scroll-behavior: smooth` makes scroll assertions race an animation.** Tests that scroll and then assert must use `window.scrollTo({ behavior: 'instant' })`, or they measure a position the page is still travelling towards.

10. **Intermittent failures traced to the runner, not the site.** Across a dozen full runs, roughly one test in four hundred would fail — TC-03, TC-04, TC-11e and TC-12b took turns, on different engines. Each passed in isolation, in a project-scoped run, and usually in the very next full run, and no shared state or ordering dependency existed between them.

    The investigation ruled out the obvious suspects one at a time: not a date-arithmetic bug (the failures continued when the calendar was checked and the future dates were valid), not state leaking between tests (Playwright builds a fresh context per test), not one engine's behaviour (the victims spanned Gecko, WebKit and Blink). The common factor was the load: five browser projects at Playwright's default of half the cores, on a machine with 8GB of memory, starves the renderers, and the longest tests hit the assertion timeout first.

    Fixed by addressing the cause rather than the symptom: the assertion budget was raised from 5s to 10s and concurrency capped at three workers. Two consecutive clean full runs followed, with no increase in wall-clock time. Retries stay off outside CI on purpose — they would have made this disappear from the report while leaving it in the product.

---

## 9. How to run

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
| `npm run screenshots` | Regenerate the reference screenshots in `docs/screenshots/` |

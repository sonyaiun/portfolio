# QA Test Plan — Ember & Oak landing page

| | |
|---|---|
| **Product** | Ember & Oak — single-page site for an independent coffee house, Peckham, London |
| **Build under test** | `index.html` (static single-file build, no server dependencies) |
| **Prepared by** | Sofiya Iun — Web Developer & QA |
| **Document version** | 1.1 |
| **Last executed** | 25 July 2026 |
| **Result** | 139 passed / 0 failed across 5 browser configurations |

---

## 1. Scope

### In scope

- Table booking form: validation rules, error handling, success path, form reset
- Responsive layout across the breakpoints defined in the stylesheet
- Keyboard operability and screen-reader-relevant semantics
- Cross-browser behavioural parity (Chromium, Firefox, WebKit)
- Reduced-motion preference handling

### Out of scope

- Back-end processing — the form is client-side only in this build; no reservation is persisted
- Load, security and SEO testing
- Legacy browsers (Internet Explorer, pre-2021 Safari)
- Visual pixel-comparison regression — assertions target structure and behaviour, not rendering snapshots

### Assumptions and risks

- The booking form has no server endpoint, so "success" means the confirmation state is reached correctly, not that a table was booked. When a back end is added, TC-01 must be extended to assert the network request.
- Web fonts load from Google Fonts. Under `file://` execution the fallback stack renders instead; this does not affect any assertion in this plan, all of which are layout- and behaviour-based.

---

## 2. Test environment

| Item | Detail |
|---|---|
| Host | macOS 26.5 (Apple Silicon) |
| Automation | Playwright 1.49, Node.js 24 LTS |
| Execution | Page loaded from disk over `file://` — no build step or dev server |
| Test data | Generated at runtime relative to the current date, so the suite does not expire |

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
| **760px** | Navigation collapses into a toggle-driven panel |
| **820px** | Hero, about and booking grids collapse to a single column |

Viewports exercised: 320, 375, 759, 768, 820, 1024, 1440 px.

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
| **Test data** | Name `Mira Okonkwo`, email `mira.okonkwo@example.com`, date = today + 7 days, guests `2` |

**Steps**

1. Complete every field with the test data above.
2. Activate **Confirm reservation**.

**Expected result**

- Confirmation message appears, naming the guest, party size and date.
- Message is styled as a success state (`.ok`).
- All four fields are cleared, so the next visitor does not inherit the previous booking.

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

- Submission is blocked; no confirmation appears.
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
| **Preconditions** | All fields complete except for a malformed email |
| **Test data** | `mira.okonkwo.example.com`, `mira@`, `@example.com`, `mira@example`, `mira @example.com` |

**Steps**

1. Complete the form using a malformed address.
2. Activate **Confirm reservation**.
3. Replace the address with a valid one and submit again.

**Expected result**

- Step 2: message reads *"Please enter a valid email address."*; the email field is marked `aria-invalid="true"` and receives focus.
- Step 3: submission succeeds and the invalid state is lifted (`aria-invalid="false"`) — the error does not stick after correction.

**Automated coverage** — `booking-form.spec.js` → TC-03, TC-03b

---

### TC-04 — Booking date boundary

| | |
|---|---|
| **Priority** | Major |
| **Type** | Automated |
| **Preconditions** | All fields complete |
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
| **Preconditions** | Page loaded at each viewport in the breakpoint list |

**Steps**

1. Load the page at 320, 375, 759, 768, 820, 1024 and 1440 px.
2. At each width, compare document scroll width against client width.
3. Below 760px, open the navigation panel, follow a link, confirm it closes.
4. Measure the rendered size of the menu toggle, submit button and primary call to action.
5. Confirm the booking form's paired fields stack rather than sit side by side.

**Expected result**

- No horizontal scrolling at any width.
- Above 760px: navigation links visible, toggle hidden. Below: the reverse, with the panel closed on load and `aria-expanded="false"`.
- Panel opens on activation, closes after a link is chosen, and `aria-expanded` tracks its state.
- Booking and about grids report a single column below 820px, two above.
- Interactive controls measure at least 24×24 CSS pixels (WCAG 2.2 SC 2.5.8, AA).

**Automated coverage** — `responsive.spec.js` → TC-05, TC-05a–TC-05e

---

### TC-06 — Keyboard operability and semantics

| | |
|---|---|
| **Priority** | Major |
| **Type** | Automated |
| **Preconditions** | Page loaded; mouse not used at any point |

**Steps**

1. Inspect the first focusable element in the document.
2. Tab through the booking form and note the order in which controls receive focus.
3. Complete and submit a reservation using only the keyboard.
4. Inspect the focus indicator on a focused field.
5. Below 760px, inspect the closed navigation panel.
6. Inspect the status message element and the labelling of every control.

**Expected result**

- A skip link precedes all other controls, is parked off-screen, and moves into view when focused.
- Form controls receive focus in document order; the submit button follows the last field.
- A reservation can be completed end to end without a pointing device.
- Focused elements carry a visible outline (3px, ochre, via `:focus-visible`).
- The closed navigation panel is not focusable — no tabbing into an invisible menu.
- The status message is a live region (`role="status"`, `aria-live="polite"`).
- Every control has an associated `<label>`; the page exposes `main`, `navigation` and `contentinfo` landmarks and exactly one `h1`.

**Automated coverage** — `accessibility.spec.js` → TC-06, TC-06a–TC-06g

---

### TC-07 — Cross-browser parity and reduced motion

| | |
|---|---|
| **Priority** | Major |
| **Type** | Automated |
| **Preconditions** | Suite executed on all five configurations in the matrix |

**Steps**

1. Run the complete suite on Chromium, Firefox, WebKit, Mobile Chrome and Mobile Safari.
2. Load the page with `prefers-reduced-motion: reduce` and inspect the steam animation and scroll behaviour.
3. Repeat with `prefers-reduced-motion: no-preference`.

**Expected result**

- Identical behavioural results on all five configurations.
- Under reduced motion: animation duration collapses to near zero and smooth scrolling reverts to `auto`.
- With motion allowed: the steam animation runs at its full 4-second cycle — the preference is honoured, not applied unconditionally.

**Automated coverage** — `accessibility.spec.js` → TC-07, TC-07a, plus the full suite executing on every project in `playwright.config.js`

---

## 6. Traceability

| Test case | Spec file | Tests |
|---|---|---|
| TC-01 | `booking-form.spec.js` | TC-01, TC-01b |
| TC-02 | `booking-form.spec.js` | TC-02, TC-02b, TC-02c |
| TC-03 | `booking-form.spec.js` | TC-03, TC-03b |
| TC-04 | `booking-form.spec.js` | TC-04, TC-04b, TC-04c |
| TC-05 | `responsive.spec.js` | TC-05 (×7 viewports), TC-05a–TC-05e |
| TC-06 | `accessibility.spec.js` | TC-06, TC-06a–TC-06g |
| TC-07 | `accessibility.spec.js` | TC-07, TC-07a + all projects |

**Run totals:** 33 tests × 5 configurations = 139 executed, 26 skipped by design.

The 26 skips are the viewport-sweep tests on the two mobile device projects: those projects exist to exercise real device metrics, and resizing their viewport from inside a test would defeat that purpose. The sweep runs on the three desktop engines instead.

---

## 7. Defect log

Defects found during the first execution against the delivered build. All were reproducible on every configuration unless noted.

| ID | Severity | Finding | Status |
|---|---|---|---|
| **DEF-01** | Major | Bookings for past dates were accepted. Submitting yesterday's date produced a confirmation. No `min` attribute on the date field and no date check in JavaScript. | Fixed |
| **DEF-02** | Major | The closed mobile navigation panel was moved off-screen with `transform: translateX(100%)` but remained focusable. Keyboard users tabbed into a menu they could not see. | Fixed |
| **DEF-03** | Moderate | The status message was not a live region. Screen-reader users received no announcement of either the error or the booking confirmation. WCAG 2.1 SC 4.1.3. | Fixed |
| **DEF-04** | Moderate | A single generic error — *"Please fill in every field with a valid email"* — was shown for every failure mode, so the user was not told which field was wrong. No `aria-invalid`, and focus stayed on the submit button. WCAG 2.1 SC 3.3.1. | Fixed |
| **DEF-05** | Moderate | No skip link. Keyboard users had to traverse the whole navigation on every visit to reach content. | Fixed |
| **DEF-06** | Minor | The mobile menu toggle rendered at 22.5×22.5 px, below the 24×24 px floor in WCAG 2.2 SC 2.5.8 (AA). | Fixed |
| **DEF-07** | Minor | The mobile navigation panel was offset by a hard-coded `top: 64px` while the header rendered taller, so the panel overlapped the header. Anchoring it to the header itself removes the dependency on a magic number. | Fixed |
| **DEF-08** | Minor | No `<main>` landmark; sections sat directly in `<body>`, leaving assistive technology without a primary content region. | Fixed |
| **DEF-09** | Minor | Form inputs had `id` but no `name` attribute. Harmless while submission is handled in JavaScript, but the form would silently post nothing the day it is wired to a back end. | Fixed |

### Fixes applied

All fixes were confined to markup, semantics and validation logic. The visual design — palette, typography, illustration and ring-motif dividers — is unchanged, with two deliberate exceptions: the menu toggle now occupies a larger touch target, and invalid fields take an amber border to accompany the error text.

Re-execution after the fixes: **139 passed, 0 failed** across all five configurations.

---

## 8. Observations (not defects)

Recorded because they shape how the results should be read, and because each cost investigation time worth documenting.

1. **WebKit keeps links and buttons out of the tab sequence** unless macOS Full Keyboard Access is enabled. Tab-based assertions on the skip link and the submit button failed on WebKit and Mobile Safari while passing on Blink and Gecko. This is browser configuration, not a page defect, so those assertions were rewritten to verify the underlying contract — document order, focusability and off-screen positioning — which holds on every engine. Testing the contract rather than one engine's habit is what makes the suite portable.

2. **`<input type="date">` is not a single tab stop in Chromium**, which splits it into day, month and year segments. A test assuming one Tab press per control passes on Firefox and fails on Chromium. The tab-order test now walks forward and asserts that controls are *encountered in order*, rather than counting keystrokes.

3. **Date handling must use local components, not `toISOString()`**, which converts to UTC and reports the wrong day either side of midnight depending on the visitor's offset. This applies to both the page and the test helpers; getting it wrong produces a suite that fails for a few hours each night. Both were written accordingly.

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

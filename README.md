# Portfolio — Full-Stack Web Development & QA

Freelance web developer since 2022, working with clients on the international market.
I build small-to-mid web products end to end — and I test them properly before handover.

Most developers ship a page and call it done. I ship a page, write a test plan against it,
automate the critical paths, and hand over a report that says exactly what was verified and
on which browsers. That combination is what this repository demonstrates.

---

## Projects

### 1. [Ember & Oak](./project-1-ember-oak) — landing page + QA suite

A single-page site for an independent coffee house in Peckham, London.
Hand-written HTML/CSS/JS: no frameworks, no page builders, no template.

| | |
|---|---|
| **Build** | Responsive single-page site, custom illustration, live trading status, filterable menu, table booking with date-aware time slots |
| **Accessibility** | Keyboard-navigable, ARIA tablist, live regions, WCAG AA contrast, respects `prefers-reduced-motion` |
| **QA** | 13-case test plan + 329 automated Playwright assertions across 5 browser/device configurations, including clock-controlled time testing |

→ [Case study](./project-1-ember-oak/README.md) · [QA test plan](./project-1-ember-oak/QA-TEST-PLAN.md)

### 2. [Bug-fix case study](./project-2-bugfix-case) — *in development*

A broken page taken apart and repaired: reproduction steps, root-cause analysis,
the fix, and regression tests that stop it coming back.

### 3. [Full-stack habit tracker](./project-3-fullstack-api) — *in development*

REST API on Node.js with a JavaScript front end and a Postman collection of API tests.

---

## Stack

**Front end** — HTML5, CSS3 (Grid, Flexbox, custom properties), vanilla JavaScript
**Back end** — Node.js, Express, REST APIs
**QA** — Playwright, manual test design, cross-browser and responsive testing, WCAG-oriented accessibility checks, Postman

## Working with me

Every project here is documented the way I document client work: what was built, what was
tested, how to run it. If you want to see the testing approach rather than the marketing
version of it, start with the [Ember & Oak test plan](./project-1-ember-oak/QA-TEST-PLAN.md).

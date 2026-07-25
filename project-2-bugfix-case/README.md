# Project 2 — Bug-fix case study

**Status:** in development

## What this case study covers

A deliberately broken marketing page — the kind of thing that lands in an inbox with
"it looks fine on my laptop but the client says it's unusable on their phone" — taken
through a full debugging cycle.

Planned structure:

```
/before        broken version, bugs intact
/after         repaired version
BUGS.md        defect log: reproduction, severity, root cause, fix
/tests         regression tests that fail on /before and pass on /after
```

## Defects to be documented

| Area | Symptom |
|---|---|
| Layout | Horizontal overflow on narrow viewports; fixed-width elements breaking the grid |
| Layout | Navigation overlapping content below the mobile breakpoint |
| Forms | Submit handler failing silently; validation not firing |
| Accessibility | Focus order broken, controls unreachable by keyboard |

Each entry gets reproduction steps, severity, root cause and the diff that fixed it —
followed by an automated regression test, so the same defect cannot return unnoticed.

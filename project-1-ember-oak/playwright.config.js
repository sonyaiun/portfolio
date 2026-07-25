// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Ember & Oak — Playwright configuration.
 *
 * The site is a static single-page build with no server-side dependencies,
 * so tests load it straight from disk over file://. See tests/helpers.js.
 *
 * Cross-browser coverage (TC-07 in QA-TEST-PLAN.md) is provided by the
 * project matrix below rather than by a dedicated spec file: every test in
 * the suite runs on all five configurations.
 */
module.exports = defineConfig({
  testDir: './tests',

  // Fail the build on CI if a test.only was committed by accident.
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  /* Deliberately below the default of half the cores. Five browser projects
     at four workers oversubscribes an 8GB laptop, and a starved renderer
     produced occasional failures in tests that pass every time on their own.
     Capping concurrency fixes the cause; retries would only hide it. */
  workers: process.env.CI ? 1 : 3,
  fullyParallel: true,

  /* The default 5s assumes the machine is not busy. Running five browser
     projects at once on a laptop makes that assumption false, and a starved
     renderer produced false failures in tests that pass every time on their
     own. A longer budget removes the false negatives without hiding real
     ones: a genuinely broken assertion still fails, it just takes longer. */
  expect: { timeout: 10000 },

  reporter: [
    ['html', { open: 'never' }],
    ['list'],
  ],

  use: {
    // Diagnostics kept for failures only — keeps the report small but useful.
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 13'] },
    },
  ],
});

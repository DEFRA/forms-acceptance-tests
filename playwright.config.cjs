import { defineConfig, devices } from '@playwright/test'

// Each worker signs in as its own user (see tests/utils/users.ts), because
// workers sharing a designer session overwrite each other's form answers.
// Playwright loads this file again in every worker with TEST_PARALLEL_INDEX
// set, so each worker picks up its own session file
const storageState = `playwright/.auth/user-${process.env.TEST_PARALLEL_INDEX ?? 0}.json`

const FORM_HISTORY_TEST = /3\.7 - form_history\.spec\.ts/
// The accessibility project runs these, so Google Chrome skips them
const ACCESSIBILITY_TESTS = /2\.Accessibility\//

export default defineConfig({
  globalSetup: require.resolve('./global-setup'),
  globalTeardown: require.resolve('./global-teardown'),

  timeout: 15000,
  expect: {
    timeout: 2000
  },
  // One acceptance user exists for each of up to 5 workers. 3 by default, as
  // a laptop running the harness slows down past that
  workers: 3,

  projects: [
    {
      name: 'Google Chrome',
      testDir: 'tests/',
      testIgnore: [FORM_HISTORY_TEST, ACCESSIBILITY_TESTS],

      use: {
        ...devices['Desktop Chrome'],
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
        channel: 'chrome',
        storageState,
        baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
        acceptDownloads: true
      }
    },
    {
      name: 'accessibility',
      testDir: 'tests/2.Accessibility',
      use: {
        ...devices['Desktop Chrome'],
        trace: 'on-first-retry',
        channel: 'chrome',
        storageState,
        baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
        acceptDownloads: true
      }
    },
    {
      // Form history comes through the audit queue, which falls behind while
      // several workers create forms. Run it once the other tests are done
      // and the queue has had time to catch up
      name: 'form history',
      testDir: 'tests/',
      testMatch: FORM_HISTORY_TEST,
      dependencies: ['Google Chrome', 'accessibility'],
      use: {
        ...devices['Desktop Chrome'],
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
        channel: 'chrome',
        storageState,
        baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
        acceptDownloads: true
      }
    }
    // Opt out of parallel tests on CI.

    // {
    //   name: 'firefox',
    //   use: {
    //     ...devices['Desktop Firefox'],
    //     // Use prepared auth state.
    //     storageState: 'playwright/.auth/user.json',
    //   },
    //   dependencies: ['setup'],
    // },
  ],

  // reporter: [["allure-playwright"]]
  reporter: [['line'], ['html'], ['allure-playwright']]
})

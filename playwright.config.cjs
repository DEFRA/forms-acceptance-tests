import { defineConfig, devices } from '@playwright/test'

// Each worker signs in as its own user (see tests/utils/users.ts), because
// workers sharing a designer session overwrite each other's form answers.
// Playwright loads this file again in every worker with TEST_PARALLEL_INDEX
// set, so each worker picks up its own session file
const storageState = `playwright/.auth/user-${process.env.TEST_PARALLEL_INDEX ?? 0}.json`

export default defineConfig({
  globalSetup: require.resolve('./global-setup'),
  globalTeardown: require.resolve('./global-teardown'),

  timeout: 15000,
  expect: {
    timeout: 2000
  },
  // One worker by default, locally and in CI. Pass --workers 2 or 3 to run in
  // parallel: one acceptance user exists for each of up to 3 workers
  workers: 1,

  projects: [
    {
      name: 'Google Chrome',
      testDir: 'tests/',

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

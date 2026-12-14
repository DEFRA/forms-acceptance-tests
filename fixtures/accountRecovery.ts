import { test as base, type Browser } from '@playwright/test'

import { RecoveryJourney } from '~/tests/utils/accountRecovery.js'
import { createSignIn } from '~/tests/utils/citizenSignIn.js'
import {
  clearCodeRequestLimits,
  newTestEmail,
  type TestAccount
} from '~/tests/utils/identity.js'

type Fixtures = {
  /**
   * A new sign-in, created in a browser of its own, so the test's page starts
   * signed out
   */
  account: TestAccount
  /** A second new sign-in, made the same way as account */
  otherAccount: TestAccount
  /** A new test address to change the sign-in's email address to */
  newEmail: string
  /** The recovery journey, in English, on the test's page */
  recovery: RecoveryJourney
}

async function createSignInInNewBrowser(browser: Browser) {
  const context = await browser.newContext()
  const account = await createSignIn(await context.newPage())
  await context.close()
  // There are only 1000 test mobile numbers, so an earlier test may have
  // asked for codes for this one. Start its count of code requests at zero.
  await clearCodeRequestLimits(account)
  return account
}

export const test = base.extend<Fixtures>({
  account: async ({ browser }, use) => {
    await use(await createSignInInNewBrowser(browser))
  },
  otherAccount: async ({ browser }, use) => {
    await use(await createSignInInNewBrowser(browser))
  },
  // eslint-disable-next-line no-empty-pattern
  newEmail: async ({}, use) => {
    await use(newTestEmail('recovered'))
  },
  recovery: async ({ page }, use) => {
    await use(new RecoveryJourney(page))
  }
})

export { expect } from '@playwright/test'

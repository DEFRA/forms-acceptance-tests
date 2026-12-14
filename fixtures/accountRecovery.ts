import { test as base } from '@playwright/test'

import { RecoveryJourney } from '~/tests/utils/accountRecovery.js'
import { createSignIn } from '~/tests/utils/citizenSignIn.js'
import { newTestEmail, type TestAccount } from '~/tests/utils/identity.js'

type Fixtures = {
  /**
   * A new sign-in, created in a browser of its own, so the test's page starts
   * signed out
   */
  account: TestAccount
  /** A new test address to change the sign-in's email address to */
  newEmail: string
  /** The recovery journey, in English, on the test's page */
  recovery: RecoveryJourney
}

export const test = base.extend<Fixtures>({
  account: async ({ browser }, use) => {
    const context = await browser.newContext()
    const account = await createSignIn(await context.newPage())
    await context.close()
    await use(account)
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

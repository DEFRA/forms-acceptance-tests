import { expect, type Locator, type Page } from '@playwright/test'

import { RunnerPage } from '~/pages/runner/RunnerPage.js'

/** The page forms-runner shows once the user has signed out */
export class SignedOutPage extends RunnerPage {
  readonly heading: Locator

  constructor(page: Page) {
    super(page)
    this.heading = page.getByRole('heading', {
      level: 1,
      name: 'You have signed out'
    })
  }

  async expectToBeShown() {
    await expect(this.page).toHaveURL(/\/auth\/signed-out(?:[?#]|$)/)
    await expect(this.heading).toBeVisible()
  }
}

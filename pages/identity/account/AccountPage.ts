import { expect, type Locator, type Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/**
 * The "Security settings" page, where a signed-in user can change their
 * email address or mobile number, or delete their sign-in. forms-runner
 * links to it from its homepage.
 */
export class AccountPage extends IdentityPage {
  readonly changeEmailLink: Locator
  readonly changePhoneLink: Locator
  readonly deleteLink: Locator

  constructor(page: Page, language: Language = 'en') {
    const text = IDENTITY_TEXT[language].account
    super(page, language, '/account', text.heading)
    this.changeEmailLink = page.getByRole('link', {
      name: text.changeEmailLink
    })
    this.changePhoneLink = page.getByRole('link', {
      name: text.changePhoneLink
    })
    this.deleteLink = page.getByRole('link', { name: text.deleteLink })
  }

  /** Checks the page shows a success banner with this message */
  async expectSuccessBanner(message: string) {
    await expect(this.page.getByRole('main')).toContainText(message)
  }
}

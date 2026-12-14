import { expect, type Locator, type Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/**
 * Shown in place of "Check your phone" when the email address and mobile
 * number entered for recovery do not belong to the same sign-in. It keeps the
 * address of the recovery details page.
 */
export class NoMatchPage extends IdentityPage {
  readonly tryAgainLink: Locator
  readonly createSignInButton: Locator

  constructor(page: Page, language: Language = 'en') {
    const text = IDENTITY_TEXT[language].noMatch
    super(page, language, 'recover/cant-access', text.heading)
    this.tryAgainLink = page.getByRole('link', { name: text.tryAgainLink })
    this.createSignInButton = page.getByRole('button', {
      name: text.createSignInButton
    })
  }

  /** Checks the page lists the details that were entered */
  async expectDetails(email: string, phoneNumber: string) {
    const main = this.page.getByRole('main')
    await expect(main).toContainText(email)
    await expect(main).toContainText(phoneNumber)
  }
}

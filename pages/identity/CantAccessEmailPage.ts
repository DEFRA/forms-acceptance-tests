import type { Locator, Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/**
 * The first page of account recovery: asks for the email address and mobile
 * number of the sign-in to recover.
 */
export class CantAccessEmailPage extends IdentityPage {
  readonly emailInput: Locator
  readonly phoneInput: Locator

  constructor(page: Page, language: Language = 'en') {
    const text = IDENTITY_TEXT[language].cantAccessEmail
    super(page, language, 'recover/cant-access', text.heading)
    this.emailInput = page.getByRole('textbox', {
      name: text.emailLabel,
      exact: true
    })
    this.phoneInput = page.getByRole('textbox', {
      name: text.phoneLabel,
      exact: true
    })
  }

  async enterDetails(email: string, phoneNumber: string) {
    await this.emailInput.fill(email)
    await this.phoneInput.fill(phoneNumber)
    await this.continueButton.click()
  }
}

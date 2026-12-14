import type { Locator, Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/** The first page of sign-in, which asks for the email address */
export class SignInEmailPage extends IdentityPage {
  readonly emailInput: Locator
  readonly cantAccessEmailLink: Locator
  readonly switchLanguageLink: Locator

  constructor(page: Page, language: Language = 'en') {
    const text = IDENTITY_TEXT[language].signInEmail
    super(page, language, 'email', text.heading)
    this.emailInput = page.getByRole('textbox', { name: text.emailLabel })
    this.cantAccessEmailLink = page.getByRole('link', {
      name: text.cantAccessEmailLink
    })
    this.switchLanguageLink = page.getByRole('link', {
      name: this.text.switchLanguageLink,
      exact: true
    })
  }

  async enterEmail(email: string) {
    await this.emailInput.fill(email)
    await this.continueButton.click()
  }
}

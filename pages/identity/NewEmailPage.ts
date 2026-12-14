import type { Locator, Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/** Asks for the email address the recovered sign-in will use from now on */
export class NewEmailPage extends IdentityPage {
  readonly emailInput: Locator

  constructor(page: Page, language: Language = 'en') {
    const text = IDENTITY_TEXT[language].newEmail
    super(page, language, 'recover/new-email', text.heading)
    this.emailInput = page.getByRole('textbox', { name: text.emailLabel })
  }

  async enterEmail(email: string) {
    await this.emailInput.fill(email)
    await this.continueButton.click()
  }
}

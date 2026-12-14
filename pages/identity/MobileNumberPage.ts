import type { Locator, Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/**
 * Asks a new user for their mobile number. It is only shown when the email
 * address does not belong to a sign-in yet, as the last step of creating one.
 */
export class MobileNumberPage extends IdentityPage {
  readonly phoneInput: Locator

  constructor(page: Page, language: Language = 'en') {
    const text = IDENTITY_TEXT[language].mobileNumber
    super(page, language, 'phone', text.heading)
    this.phoneInput = page.getByRole('textbox', { name: text.phoneLabel })
  }

  async enterPhoneNumber(phoneNumber: string) {
    await this.phoneInput.fill(phoneNumber)
    await this.continueButton.click()
  }
}

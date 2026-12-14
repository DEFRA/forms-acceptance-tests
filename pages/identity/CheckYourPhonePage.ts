import { expect, type Locator, type Page } from '@playwright/test'

import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'
import { SecurityCodePage } from '~/pages/identity/SecurityCodePage.js'

/** Asks for the recovery code sent by text message */
export class CheckYourPhonePage extends SecurityCodePage {
  readonly sendCodeAgainLink: Locator

  constructor(page: Page, language: Language = 'en') {
    const text = IDENTITY_TEXT[language].checkYourPhone
    super(page, language, 'recover/check-phone', text.heading)
    this.sendCodeAgainLink = page.getByRole('link', {
      name: text.sendCodeAgainLink
    })
  }

  /** Checks the page names the last 4 digits of the number the code went to */
  async expectPhoneEnding(phoneNumber: string) {
    const lastFourDigits = phoneNumber.replace(/\D/g, '').slice(-4)
    await expect(this.page.getByRole('main')).toContainText(
      `${this.text.checkYourPhone.phoneEnding} ${lastFourDigits}`
    )
  }

  /** Opens "Problems with the security code?" and follows its link */
  async openGetSecurityCode() {
    await this.problemsWithCode.click()
    await this.sendCodeAgainLink.click()
  }
}

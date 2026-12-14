import { expect, type Locator, type Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/**
 * Shown when a security code has expired or has been used up by wrong
 * guesses. Its button sends a new code.
 */
export class CodeExpiredPage extends IdentityPage {
  readonly sendNewCodeButton: Locator

  /**
   * @param path - the page's path after /interaction/{uid}/, as each code
   * has its own expired page
   */
  constructor(page: Page, path: string, language: Language = 'en') {
    const text = IDENTITY_TEXT[language].codeExpired
    super(page, language, path, text.heading)
    this.sendNewCodeButton = page.getByRole('button', { name: text.button })
  }

  /** Checks the page names the email address the code was sent to */
  async expectSentToEmail(email: string) {
    await expect(this.page.getByRole('main')).toContainText(
      `${this.text.codeExpired.sentToEmail} ${email}`
    )
  }

  /** Checks the page names the last 4 digits of the number the code went to */
  async expectSentToPhoneEnding(phoneNumber: string) {
    const lastFourDigits = phoneNumber.replace(/\D/g, '').slice(-4)
    await expect(this.page.getByRole('main')).toContainText(
      `${this.text.codeExpired.sentToPhone} ${lastFourDigits}`
    )
  }
}

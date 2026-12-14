import { expect, type Locator, type Page } from '@playwright/test'

import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'
import { SecurityCodePage } from '~/pages/identity/SecurityCodePage.js'

/** Asks for the recovery code sent to the new email address */
export class CheckNewEmailPage extends SecurityCodePage {
  readonly sendCodeAgainButton: Locator

  constructor(page: Page, language: Language = 'en') {
    super(
      page,
      language,
      'recover/check-new-email',
      IDENTITY_TEXT[language].checkYourEmail.heading
    )
    this.sendCodeAgainButton = page.getByRole('button', {
      name: IDENTITY_TEXT[language].checkNewEmail.sendCodeAgainButton
    })
  }

  async expectSentTo(email: string) {
    await expect(this.page.getByRole('main')).toContainText(
      `${this.text.checkYourEmail.sentTo} ${email}`
    )
  }
}

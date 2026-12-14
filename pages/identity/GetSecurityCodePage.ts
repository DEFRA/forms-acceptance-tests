import type { Locator, Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/** Sends a new recovery code by text message */
export class GetSecurityCodePage extends IdentityPage {
  readonly getSecurityCodeButton: Locator

  constructor(page: Page, language: Language = 'en') {
    const text = IDENTITY_TEXT[language].getSecurityCode
    super(page, language, 'recover/get-security-code', text.heading)
    this.getSecurityCodeButton = page.getByRole('button', {
      name: text.button
    })
  }
}

import type { Page } from '@playwright/test'

import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'
import { SecurityCodePage } from '~/pages/identity/SecurityCodePage.js'

/** Asks for the code sent to the address entered on the sign-in email page */
export class CheckYourEmailPage extends SecurityCodePage {
  constructor(page: Page, language: Language = 'en') {
    super(
      page,
      language,
      'code',
      IDENTITY_TEXT[language].checkYourEmail.heading
    )
  }
}

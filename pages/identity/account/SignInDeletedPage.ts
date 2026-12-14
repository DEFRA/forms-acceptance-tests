import type { Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/** Shown once the user has deleted their sign-in */
export class SignInDeletedPage extends IdentityPage {
  constructor(page: Page, language: Language = 'en') {
    super(
      page,
      language,
      '/account/delete-account/email-code',
      IDENTITY_TEXT[language].account.deletedHeading
    )
  }
}

import type { Locator, Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/** Asks the user to confirm they want to sign out */
export class SignOutPage extends IdentityPage {
  readonly signOutButton: Locator

  constructor(page: Page, language: Language = 'en') {
    const text = IDENTITY_TEXT[language].signOut
    super(page, language, '/session/end', text.heading)
    this.signOutButton = page.getByRole('button', {
      name: text.button,
      exact: true
    })
  }
}

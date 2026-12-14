import { expect, type Locator, type Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/**
 * The last page of account recovery. Its button signs the user in and
 * returns them to the form.
 */
export class EmailChangedPage extends IdentityPage {
  readonly returnToFormButton: Locator

  constructor(page: Page, language: Language = 'en') {
    const text = IDENTITY_TEXT[language].emailChanged
    super(page, language, 'recover/email-changed', text.heading)
    this.returnToFormButton = page.getByRole('button', { name: text.button })
  }

  async expectNewEmail(email: string) {
    await expect(this.page.getByRole('main')).toContainText(email)
  }
}

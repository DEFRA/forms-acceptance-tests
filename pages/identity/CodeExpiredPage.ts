import type { Locator, Page } from '@playwright/test'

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
}

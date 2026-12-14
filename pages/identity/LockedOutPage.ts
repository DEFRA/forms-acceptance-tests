import { expect, type Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/**
 * Shown in place of a new security code when too many codes have been sent to
 * the same mobile number or email address
 */
export class LockedOutPage extends IdentityPage {
  /**
   * @param path - the page's path after /interaction/{uid}/, which is the
   * address the request for a new code was sent to
   */
  constructor(page: Page, path: string, language: Language = 'en') {
    super(page, language, path, IDENTITY_TEXT[language].lockedOut.heading)
  }

  /**
   * Checks the page says how long is left until a code can be sent again
   * @param duration - the time left as the page words it, such as "2 hours"
   */
  async expectTimeLeft(duration: string) {
    const text = this.text.lockedOut
    const main = this.page.getByRole('main')
    await expect(main).toContainText(text.body)
    await expect(main).toContainText(`${text.tryAgainIn} ${duration}.`)
  }
}

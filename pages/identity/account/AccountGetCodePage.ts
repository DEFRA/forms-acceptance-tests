import type { Locator, Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/**
 * The first page of a change on the account page. Its button sends a
 * security code to the user, to check it is them.
 */
export class AccountGetCodePage extends IdentityPage {
  readonly getCodeButton: Locator

  /**
   * @param path - the page's path, such as /account/change-email
   * @param buttonText - the text of the button that sends the code
   */
  constructor(
    page: Page,
    path: string,
    buttonText: string,
    language: Language = 'en'
  ) {
    super(page, language, path, IDENTITY_TEXT[language].account.getCodeHeading)
    this.getCodeButton = page.getByRole('button', {
      name: buttonText,
      exact: true
    })
  }
}

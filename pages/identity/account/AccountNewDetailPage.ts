import type { Locator, Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import type { Language } from '~/pages/identity/IdentityText.js'

/**
 * A page of a change on the account page that asks for the new email address
 * or mobile number
 */
export class AccountNewDetailPage extends IdentityPage {
  readonly input: Locator
  readonly submitButton: Locator

  /**
   * @param path - the page's path, such as /account/change-email/enter-email
   * @param submitButtonText - the text of the button that sends the new
   * detail
   */
  constructor(
    page: Page,
    path: string,
    headingText: string,
    submitButtonText: string,
    language: Language = 'en'
  ) {
    super(page, language, path, headingText)
    // Each of these pages has a single text box
    this.input = page.getByRole('main').getByRole('textbox')
    this.submitButton = page.getByRole('button', {
      name: submitButtonText,
      exact: true
    })
  }

  async enter(value: string) {
    await this.input.fill(value)
    await this.submitButton.click()
  }
}

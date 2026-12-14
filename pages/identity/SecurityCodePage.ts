import { expect, type Locator, type Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import type { Language } from '~/pages/identity/IdentityText.js'

/**
 * A page that asks for a 6 digit security code sent by email or text
 * message.
 */
export class SecurityCodePage extends IdentityPage {
  readonly codeInput: Locator
  readonly problemsWithCode: Locator
  readonly codeSentBanner: Locator
  readonly codeNotCorrectError: Locator
  /** The button that sends the code */
  readonly submitButton: Locator

  /**
   * @param submitButtonText - the text of the button that sends the code,
   * where it is not the usual "Continue"
   */
  constructor(
    page: Page,
    language: Language,
    path: string,
    headingText: string,
    submitButtonText?: string
  ) {
    super(page, language, path, headingText)
    this.submitButton = submitButtonText
      ? page.getByRole('button', { name: submitButtonText, exact: true })
      : this.continueButton
    this.codeInput = page.getByRole('textbox', {
      name: this.text.securityCodeLabel
    })
    this.problemsWithCode = page.getByText(this.text.problemsWithCode)
    this.codeSentBanner = page.getByText(this.text.codeSentBanner)
    this.codeNotCorrectError = page
      .getByRole('alert')
      .filter({ hasText: this.text.codeNotCorrectError })
  }

  async enterCode(code: string) {
    await this.codeInput.fill(code)
    await this.submitButton.click()
  }

  /**
   * Enters a code the server rejects, and waits until the page has been
   * shown again with the error. The page is shown again with an empty code
   * box, so an empty box shows the new page has loaded: the old page still
   * has the code that was typed, and may already show the error from an
   * earlier attempt.
   */
  async enterWrongCode(code: string) {
    await this.enterCode(code)
    await expect(this.codeInput).toHaveValue('')
    await expect(this.codeNotCorrectError).toBeVisible()
  }
}

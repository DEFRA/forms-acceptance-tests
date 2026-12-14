import type { Page } from '@playwright/test'

import type { Language } from '~/pages/identity/IdentityText.js'
import { SecurityCodePage } from '~/pages/identity/SecurityCodePage.js'

/** A page of a change on the account page that asks for a security code */
export class AccountCodePage extends SecurityCodePage {
  /**
   * @param path - the page's path, such as /account/change-email/email-code
   * @param submitButtonText - the text of the button that sends the code,
   * where it is not the usual "Continue"
   */
  constructor(
    page: Page,
    path: string,
    headingText: string,
    submitButtonText?: string,
    language: Language = 'en'
  ) {
    super(page, language, path, headingText, submitButtonText)
  }
}

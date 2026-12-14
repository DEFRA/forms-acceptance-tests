import type { Page } from '@playwright/test'

import { IdentityPage } from '~/pages/identity/IdentityPage.js'
import { IDENTITY_TEXT, type Language } from '~/pages/identity/IdentityText.js'

/**
 * Shown at the address of a sign-in page when the sign-in has expired, or
 * when the browser did not start it
 */
export class TimedOutPage extends IdentityPage {
  /** @param path - the page's path after /interaction/{uid}/ */
  constructor(page: Page, path: string, language: Language = 'en') {
    super(page, language, path, IDENTITY_TEXT[language].timedOut.heading)
  }
}

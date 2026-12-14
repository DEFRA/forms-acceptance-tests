import { expect, type Locator, type Page } from '@playwright/test'

import {
  IDENTITY_TEXT,
  type IdentityText,
  type Language
} from '~/pages/identity/IdentityText.js'

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
}

/**
 * A page of forms-identity-ui, the sign-in service forms-runner sends users
 * to. The sign-in pages sit under /interaction/{uid}/, where uid names the
 * sign-in attempt. The account pages and the sign-out page do not.
 */
export class IdentityPage {
  readonly page: Page
  readonly language: Language
  readonly text: IdentityText
  readonly heading: Locator
  readonly continueButton: Locator
  /** The "There is a problem" box at the top of a page with errors */
  readonly errorSummary: Locator
  private readonly urlPattern: RegExp

  /**
   * @param path - the page's path after /interaction/{uid}/ or, for a page
   * outside a sign-in, its path from the root, starting with /
   * @param headingText - the page's h1, in the page's language
   */
  constructor(
    page: Page,
    language: Language,
    path: string,
    headingText: string
  ) {
    this.page = page
    this.language = language
    this.text = IDENTITY_TEXT[language]
    this.heading = page.getByRole('heading', { level: 1, name: headingText })
    this.continueButton = page.getByRole('button', {
      name: this.text.continueButton,
      exact: true
    })
    this.errorSummary = page
      .getByRole('alert')
      .filter({ hasText: this.text.errorSummaryTitle })
    const pathPattern = path.startsWith('/')
      ? escapeRegExp(path)
      : `/interaction/[^/]+/${escapeRegExp(path)}`
    this.urlPattern = new RegExp(`${pathPattern}(?:[?#]|$)`)
  }

  async expectToBeShown() {
    await expect(this.page).toHaveURL(this.urlPattern)
    await expect(this.heading).toBeVisible()
  }

  /**
   * Checks the page is shown with exactly these errors in its error summary,
   * in this order
   */
  async expectErrors(...messages: string[]) {
    await expect(this.heading).toBeVisible()
    await expect(this.errorSummary.getByRole('listitem')).toHaveText(messages)
  }
}

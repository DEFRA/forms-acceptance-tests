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
 * to. Each page sits under /interaction/{uid}/, where uid names the sign-in
 * attempt.
 */
export class IdentityPage {
  readonly page: Page
  readonly language: Language
  readonly text: IdentityText
  readonly heading: Locator
  readonly continueButton: Locator
  private readonly urlPattern: RegExp

  /**
   * @param path - the page's path after /interaction/{uid}/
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
    this.urlPattern = new RegExp(
      `/interaction/[^/]+/${escapeRegExp(path)}(?:[?#]|$)`
    )
  }

  async expectToBeShown() {
    await expect(this.page).toHaveURL(this.urlPattern)
    await expect(this.heading).toBeVisible()
  }
}

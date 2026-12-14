import { expect, type Locator, type Page } from '@playwright/test'

/**
 * Any page of forms-runner. When a user is signed in, the header shows their
 * email address and a "Sign out" link.
 */
export class RunnerPage {
  readonly page: Page
  readonly header: Locator
  readonly signOutLink: Locator

  constructor(page: Page) {
    this.page = page
    this.header = page.getByRole('banner')
    this.signOutLink = this.header.getByRole('link', { name: 'Sign out' })
  }

  /** Checks the page is a page of the form at formPath, such as /form/my-form */
  async expectOnForm(formPath: string) {
    await expect(this.page).toHaveURL((url) =>
      url.pathname.startsWith(`${formPath}/`)
    )
  }

  async expectSignedInAs(email: string) {
    await expect(this.signOutLink).toBeVisible()
    await expect(this.header).toContainText(email)
  }

  async expectSignedOut(email: string) {
    await expect(this.signOutLink).toBeHidden()
    await expect(this.header).not.toContainText(email)
  }
}

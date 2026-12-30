import { Page, Locator, expect } from '@playwright/test'

/** The "Are you sure you want to copy" page in the designer */
export class CopyPageConfirmationPage {
  readonly page: Page
  readonly copyPageButton: Locator
  readonly cancelButton: Locator

  constructor(page: Page) {
    this.page = page
    this.copyPageButton = page.getByRole('button', {
      name: 'Copy page',
      exact: true
    })
    this.cancelButton = page.getByRole('button', {
      name: 'Cancel',
      exact: true
    })
  }

  /** Checks which page will be copied, and the name the copy will get */
  async verifyCopyDetails(
    pageNumber: number,
    pageTitle: string,
    copyTitle: string
  ) {
    await expect(
      this.page.getByRole('heading', {
        name: `Are you sure you want to copy Page ${pageNumber}, "${pageTitle}"?`,
        exact: true
      })
    ).toBeVisible()
    await expect(
      this.page.getByText(
        `A copy will be added after this page and named "${copyTitle}".`,
        { exact: true }
      )
    ).toBeVisible()
  }

  async confirm() {
    await this.copyPageButton.click()
  }

  async cancel() {
    await this.cancelButton.click()
  }
}

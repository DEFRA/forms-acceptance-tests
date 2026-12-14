import { Page, Locator, expect } from '@playwright/test'

export class ReOrderPages {
  readonly page: Page
  readonly mainHeading: Locator
  readonly caption: Locator
  readonly description: Locator
  readonly saveChangesButton: Locator
  readonly reorderableList: Locator
  readonly reorderableItems: Locator

  constructor(page: Page) {
    this.page = page
    this.mainHeading = page.getByRole('heading', {
      level: 1,
      name: /Re-order pages/
    })
    this.caption = page.locator('.app-masthead__caption')
    this.description = page.locator('.app-masthead__description')
    this.saveChangesButton = page.getByRole('button', { name: 'Save changes' })
    this.reorderableList = page.locator('ol.app-reorderable-list')
    this.reorderableItems = page.locator('li.app-reorderable-list__item')
  }

  async getPageTitles(): Promise<string[]> {
    return this.page
      .locator('.govuk-summary-card__title.page-title')
      .allTextContents()
  }

  /**
   * Moves a page up one place with its Up button. The button only shows once
   * the reorder script has started, so a click is never lost the way an early
   * drag can be.
   */
  async movePageUp(pageTitle: string) {
    await this.reorderableItems
      .filter({ hasText: pageTitle })
      .locator('.js-reorderable-list-up')
      .click()
  }

  async saveChanges() {
    await this.saveChangesButton.click()
  }

  async verifyStructure() {
    await expect(this.mainHeading).toBeVisible()
    await expect(this.caption).toBeVisible()
    await expect(this.description).toBeVisible()
    await expect(this.saveChangesButton).toBeVisible()
    await expect(this.reorderableList).toBeVisible()
    await expect(this.reorderableItems.first()).toBeVisible()
  }
}

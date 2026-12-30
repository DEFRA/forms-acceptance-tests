import { expect, Page, Locator } from '@playwright/test'
import { BasePage } from '~/pages/BasePage.js'

export class EditQuestionPage extends BasePage {
  // Locators for page elements
  readonly pageHeading: Locator
  readonly questionInput: Locator
  readonly hintTextInput: Locator
  readonly optionalCheckbox: Locator
  readonly giveInstructionsCheckbox: Locator
  readonly sssiCheckbox: Locator
  readonly shortDescriptionInput: Locator
  readonly declarationTextInput: Locator
  readonly minLengthInput: Locator
  readonly maxLengthInput: Locator
  readonly minFilesInput: Locator
  readonly maxFilesInput: Locator
  readonly exactFilesInput: Locator
  readonly minChecksInput: Locator
  readonly maxChecksInput: Locator
  readonly exactChecksInput: Locator
  readonly lowestNumberInput: Locator
  readonly highestNumberInput: Locator
  readonly regexInput: Locator
  readonly classesInput: Locator
  readonly saveAndContinueButton: Locator
  readonly deleteQuestionLink: Locator
  readonly previewPageButton: Locator
  readonly previewErrorMessagesButton: Locator
  readonly addItemButton: Locator
  readonly itemTextBox: Locator
  readonly saveItemButton: Locator
  readonly radioHint: Locator
  readonly advancedFeaturesLink: Locator
  readonly uniqueIdentifierInput: Locator
  readonly cancelLink: Locator
  readonly reorderLink: Locator
  readonly doneLink: Locator
  readonly pagePreviewLabel: Locator
  readonly questionText: Locator

  constructor(page: Page) {
    super(page)

    // Initialize locators using ARIA attributes
    this.pageHeading = page.getByRole('heading', {
      name: /Edit page \d+: question \d+/
    })
    this.questionInput = page.getByRole('textbox', { name: 'Question' })
    this.hintTextInput = page.getByLabel('Hint text (optional)')
    this.optionalCheckbox = page.getByLabel('Make this question optional')
    this.giveInstructionsCheckbox = page.getByLabel(
      'Give instructions to help users answer this question'
    )
    // Accessible locator for SSSI checkbox (uses visible label)
    this.sssiCheckbox = page.getByRole('checkbox', {
      name: 'Sites of Special Scientific Interest'
    })
    this.shortDescriptionInput = page.getByLabel('Short description')
    this.declarationTextInput = page.getByLabel('Declaration text')
    this.minLengthInput = page.getByLabel('Minimum character length (optional)')
    this.maxLengthInput = page.getByLabel('Maximum character length (optional)')
    this.minFilesInput = page.getByLabel('Minimum file count (optional)')
    this.maxFilesInput = page.getByLabel('Maximum file count (optional)')
    this.exactFilesInput = page.getByLabel('Exact file count (optional)')
    this.minChecksInput = page.getByLabel('Minimum items (optional)')
    this.maxChecksInput = page.getByLabel('Maximum items (optional)')
    this.exactChecksInput = page.getByLabel('Exact items (optional)')
    this.lowestNumberInput = page.getByLabel(
      'Lowest number users can enter (optional)'
    )
    this.highestNumberInput = page.getByLabel(
      'Highest number users can enter (optional)'
    )
    this.regexInput = page.getByLabel('Regex (optional)')
    this.classesInput = page.getByLabel('Classes (optional)')
    this.saveAndContinueButton = page.getByRole('button', {
      name: 'Save and continue'
    })
    this.deleteQuestionLink = page.getByRole('link', {
      name: 'Delete question'
    })
    this.previewPageButton = page.getByRole('button', { name: 'Preview page' })
    this.previewErrorMessagesButton = page.getByRole('button', {
      name: 'Preview error messages'
    })
    this.addItemButton = page.getByRole('button', { name: 'Add item to list' })
    this.itemTextBox = page.getByRole('textbox', { name: 'Item' })
    this.saveItemButton = page.getByRole('button', { name: 'Save item' })
    this.radioHint = page.locator('#radioHint')
    this.advancedFeaturesLink = page.getByText('Advanced features', {
      exact: true
    })
    this.uniqueIdentifierInput = page.getByRole('textbox', {
      name: 'Unique identifier (optional)'
    })
    this.cancelLink = page.getByRole('link', { name: 'Cancel' })
    this.reorderLink = page.getByRole('link', { name: 'Re-order' })
    this.doneLink = page.getByRole('link', { name: 'Done' })
    this.pagePreviewLabel = page.getByLabel('Page preview')
    this.questionText = page.getByText('Question', { exact: true })
  }

  async getPageHeadingText(): Promise<string> {
    const text = await this.pageHeading.textContent()
    return text ?? ''
  }

  async fillQuestionDetails(
    question: string,
    hintText: string,
    shortDescription: string
  ) {
    await this.questionInput.fill(question)
    await this.hintTextInput.fill(hintText)
    await this.shortDescriptionInput.fill(shortDescription)
  }

  async setOptionalCheckbox(isOptional: boolean) {
    if (isOptional) {
      await this.optionalCheckbox.check()
    } else {
      await this.optionalCheckbox.uncheck()
    }
  }

  async setGiveInstructionsCheckbox(giveInstructions: boolean) {
    if (giveInstructions) {
      await this.giveInstructionsCheckbox.check()
    } else {
      await this.giveInstructionsCheckbox.uncheck()
    }
  }

  async setSssiCheckbox(isChecked: boolean) {
    if (isChecked) {
      await this.sssiCheckbox.check()
    } else {
      await this.sssiCheckbox.uncheck()
    }
  }

  async expandAdditionalSettings() {
    // Some question types (such as maps) show the section open already, so
    // only click when it is closed or the click would close it. Others (such
    // as location fields before a format is chosen) show a plain heading with
    // no <details>, so just click as before.
    const toggle = this.page.getByText('Additional settings (optional)', {
      exact: true
    })
    const details = this.page.locator('details', { has: toggle })
    // Wait for the page, or a slow load counts no <details> and the click
    // closes a section that was open
    await toggle.waitFor()
    const isOpen =
      (await details.count()) > 0 &&
      (await details.evaluate((el) => (el as HTMLDetailsElement).open))
    if (!isOpen) {
      await toggle.click()
    }
  }

  async setAnswerLimits(minLength: string, maxLength: string, regex: string) {
    await this.minLengthInput.fill(minLength)
    await this.maxLengthInput.fill(maxLength)
    await this.regexInput.fill(regex)
  }

  /**
   * Fills the file upload count settings that are given and leaves the rest
   * alone. Takes strings so tests can enter invalid values.
   */
  async setFileCounts(counts: { min?: string; max?: string; exact?: string }) {
    if (counts.min !== undefined) await this.minFilesInput.fill(counts.min)
    if (counts.max !== undefined) await this.maxFilesInput.fill(counts.max)
    if (counts.exact !== undefined)
      await this.exactFilesInput.fill(counts.exact)
  }

  /**
   * Fills the checkboxes item count settings that are given and leaves the
   * rest alone. Takes strings so tests can enter invalid values.
   */
  async setCheckCounts(counts: { min?: string; max?: string; exact?: string }) {
    if (counts.min !== undefined) await this.minChecksInput.fill(counts.min)
    if (counts.max !== undefined) await this.maxChecksInput.fill(counts.max)
    if (counts.exact !== undefined)
      await this.exactChecksInput.fill(counts.exact)
  }

  /**
   * Geospatial questions label their feature counts "Minimum items",
   * "Maximum items" and "Exact items", the same as checkboxes
   */
  async setFeatureCounts(counts: {
    min?: string
    max?: string
    exact?: string
  }) {
    await this.setCheckCounts(counts)
  }

  /**
   * Fills the number range settings that are given and leaves the rest
   * alone. Takes strings so tests can enter invalid values.
   */
  async setNumberRange(range: { lowest?: string; highest?: string }) {
    if (range.lowest !== undefined)
      await this.lowestNumberInput.fill(range.lowest)
    if (range.highest !== undefined)
      await this.highestNumberInput.fill(range.highest)
  }

  async enterDeclarationText(declarationText: string) {
    await this.declarationTextInput.fill(declarationText)
  }

  async setClasses(classes: string) {
    await this.classesInput.fill(classes)
  }

  async clickSaveAndContinue() {
    await this.saveAndContinueButton.click()
  }

  async clickDeleteQuestion() {
    await this.deleteQuestionLink.click()
  }

  async clickPreviewPage() {
    await this.previewPageButton.click()
  }

  async clickPreviewErrorMessages() {
    await this.previewErrorMessagesButton.click()
  }

  /** The list options' text, in order */
  get listItems() {
    return this.page.locator(
      'li.app-reorderable-list__item .option-label-display'
    )
  }

  async getListItems(): Promise<string[]> {
    const listItems = await this.listItems.allTextContents()
    return listItems.map((item) => item.trim())
  }

  /** Changes the text of a list option */
  async renameListItem(item: string, newText: string): Promise<void> {
    await this.page
      .locator('li.app-reorderable-list__item')
      .filter({ hasText: item })
      .getByRole('link', { name: 'Edit' })
      .click()
    await this.itemTextBox.fill(newText)
    await this.saveItemButton.click()
    await expect(this.itemTextBox).toBeHidden()
    await expect(this.listItems.filter({ hasText: newText })).toBeVisible()
  }

  async addAutoCompleteOptions(options: string[]): Promise<void> {
    // Autocomplete questions use a single textarea where each option is on its
    // own line, rather than the "Add list item" repeater used by other lists.
    await this.page.locator('#autoCompleteOptions').fill(options.join('\n'))
  }

  async addListItems(items: string[]): Promise<void> {
    for (const item of items) {
      await this.addItemButton.click()

      // Wait for the item input to be visible and interactable
      await this.itemTextBox.waitFor({ state: 'visible', timeout: 10000 })

      // Use fill() directly rather than click() then fill() — fill focuses and types reliably
      await this.itemTextBox.fill(item, { timeout: 5000 })

      // Save reloads the page: wait for the item box to close and the item
      // to be listed before adding the next one
      await this.saveItemButton.click()
      await expect(this.itemTextBox).toBeHidden()
      await expect(
        this.page.getByText(item, { exact: true }).first()
      ).toBeVisible()
    }
  }
}

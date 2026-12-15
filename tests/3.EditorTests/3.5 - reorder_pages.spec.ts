import { test, expect } from '~/tests/fixtures.js'
import type { FormPage } from '~/pages/FormPage.js'
import type { SelectPageTypePage } from '~/pages/SelectPageTypePage.js'
import type { SelectQuestionTypePage } from '~/pages/SelectQuestionTypePage.js'
import { ReOrderPages } from '~/pages/ReOrderPages.js'

// Helper to add a page with a specific question type
async function addPage(
  formPage: FormPage,
  selectPageTypePage: SelectPageTypePage,
  selectQuestionTypePage: SelectQuestionTypePage,
  pageType: 'question' | 'guidance',
  questionType?: string,
  subtype?: string,
  questionText?: string,
  description?: string
) {
  await formPage.addNewPageButton.click()
  await selectPageTypePage.choosePageType(pageType)
  if (pageType === 'question' && questionType) {
    await selectQuestionTypePage.selectQuestionType(questionType)
    if (subtype) {
      await selectQuestionTypePage.selectSubtype(subtype)
    }
    await selectQuestionTypePage.clickSaveAndContinue()
    await formPage.createWrittenAnswer(
      questionText || 'Default question',
      description || 'Default description'
    )
  } else if (pageType === 'guidance') {
    // For guidance page, just save
    await formPage.saveAndContinueButton.click()
  }
  await formPage.clickBackToAddEditPages()
}

test.use({ formNamePrefix: 'Reorder Test Form' })

test('should allow re-ordering of pages and display Save button', async ({
  page,
  formPage,
  selectPageTypePage,
  selectQuestionTypePage,
  pageOverview,
  draftForm
}) => {
  // Step 1: Start on a new form's Add and edit pages
  await expect(page).toHaveURL(draftForm.pagesUrl)

  // Step 2: Add 4 pages with mixture of component types
  await addPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'question',
    'writtenAnswer',
    'shortAnswer',
    'What is your name?',
    'Name'
  )

  await addPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'question',
    'writtenAnswer',
    'longAnswer',
    'Tell us about yourself',
    'Bio'
  )

  await addPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'question',
    'date',
    'dateMonthYear',
    'Your date of birth',
    'DOB'
  )

  await addPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'question',
    'writtenAnswer',
    'shortAnswer',
    'What is your favourite fruit',
    'fruit'
  )

  // Step 3: Click re-order button
  await pageOverview.clickReorderPages()

  // Step 4: Check Save button is displayed
  const reorderPages = new ReOrderPages(page)
  await expect(reorderPages.saveChangesButton).toBeVisible()

  // Step 5: Move the last page to the first position
  for (let i = 0; i < 3; i++) {
    await reorderPages.movePageUp('What is your favourite fruit')
  }
  await expect(reorderPages.reorderableItems.first()).toContainText(
    'What is your favourite fruit'
  )

  // Step 6: Save the changes
  await reorderPages.saveChanges()

  // Step 7: Verify the new order
  await pageOverview.verifySuccessBanner('Changes saved successfully')
  const pageTitles = await pageOverview.getPageTitles()
  expect(pageTitles[0]).toContain('What is your favourite fruit')
})

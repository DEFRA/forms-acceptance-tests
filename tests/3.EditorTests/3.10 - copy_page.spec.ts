import type { Page } from '@playwright/test'
import { test, expect } from '~/tests/fixtures.js'
import type { FormPage } from '~/pages/FormPage.js'
import type { PageOverview } from '~/pages/PageOverview.js'
import { addWrittenQuestionPage } from '~/tests/3.EditorTests/utils.js'
import { getPreviewUrl } from '~/tests/utils/preview.js'

/**
 * Covers copying a question page in the designer. Naming rules, permissions
 * and which pages can be copied are covered by unit tests in forms-designer
 * and forms-manager.
 */

const QUESTION = 'What is your name?'
const LAST_QUESTION = 'What is your job?'
const HEADING = 'About you'
const COPY_HEADING = 'About you (copy)'
const GUIDANCE = 'Use the name on your passport'

test.use({ formNamePrefix: 'Copy page test form' })

// Applies to fixtures and hooks as well as the tests, so creating the form is
// not held to the 15 second global timeout
test.describe.configure({ timeout: 90_000 })

/** Opens a page's settings from "Add and edit pages" */
async function openPage(page: Page, pageNumber: number) {
  await page
    .getByRole('link', { name: 'Edit page' })
    .nth(pageNumber - 1)
    .click()
}

/** Gives page 1 a heading and guidance, and leaves its settings open */
async function addHeadingToFirstPage(page: Page, pageOverview: PageOverview) {
  await openPage(page, 1)
  await pageOverview.configurePageHeadingAndGuidance(HEADING, GUIDANCE)
  await pageOverview.saveChanges()
  await pageOverview.verifySuccessBanner('Changes saved successfully')
}

/** Checks the form's pages on "Add and edit pages", in order */
async function verifyPages(
  formPage: FormPage,
  pageOverview: PageOverview,
  titles: string[]
) {
  await formPage.clickBackToAddEditPages()
  await expect(
    pageOverview.pageTitles.filter({ hasText: /Page \d+:/ })
  ).toHaveText(titles.map((title, index) => `Page ${index + 1}: ${title}`))
}

/** Answers a text question in the runner, checking it is on the right page */
async function answerPage(
  page: Page,
  heading: string,
  question: string,
  answer: string
) {
  await expect(
    page.getByRole('heading', { level: 1, name: heading, exact: true })
  ).toBeVisible()
  await page.getByRole('textbox', { name: question }).fill(answer)
  await page.getByRole('button', { name: 'Continue' }).click()
}

test.describe('3.10 - Copy a question page', () => {
  test.beforeEach(
    async ({
      page,
      draftForm,
      formPage,
      selectPageTypePage,
      selectQuestionTypePage,
      pageOverview
    }) => {
      await expect(page).toHaveURL(draftForm.pagesUrl)
      for (const question of [QUESTION, LAST_QUESTION]) {
        await addWrittenQuestionPage(
          formPage,
          selectPageTypePage,
          selectQuestionTypePage,
          question,
          question
        )
      }
      await addHeadingToFirstPage(page, pageOverview)
    }
  )

  test('3.10.1 - the copy has the same content and is added after the original', async ({
    page,
    formPage,
    pageOverview,
    copyPageConfirmationPage
  }) => {
    const originalUrl = page.url()
    await pageOverview.copyPageButton.click()
    await copyPageConfirmationPage.verifyCopyDetails(1, HEADING, COPY_HEADING)
    await copyPageConfirmationPage.confirm()

    await expect(pageOverview.pageCopiedBanner).toBeVisible()
    expect(page.url()).not.toBe(originalUrl)
    await expect(pageOverview.pageHeadingInput).toHaveValue(COPY_HEADING)
    await expect(pageOverview.guidanceTextInput).toHaveValue(GUIDANCE)
    await pageOverview.verifyQuestionListed(QUESTION)

    await verifyPages(formPage, pageOverview, [
      HEADING,
      COPY_HEADING,
      LAST_QUESTION
    ])
  })

  test('3.10.2 - cancelling goes back to the page without copying it', async ({
    page,
    formPage,
    pageOverview,
    copyPageConfirmationPage
  }) => {
    const originalUrl = page.url()
    await pageOverview.copyPageButton.click()
    await copyPageConfirmationPage.verifyCopyDetails(1, HEADING, COPY_HEADING)
    await copyPageConfirmationPage.cancel()

    await expect(page).toHaveURL(originalUrl)
    await expect(pageOverview.pageHeadingInput).toHaveValue(HEADING)
    await expect(pageOverview.pageCopiedBanner).toBeHidden()
    await verifyPages(formPage, pageOverview, [HEADING, LAST_QUESTION])
  })

  test('3.10.3 - a second copy of the same page is numbered', async ({
    page,
    formPage,
    pageOverview,
    copyPageConfirmationPage
  }) => {
    const secondCopyHeading = 'About you (copy1)'

    await pageOverview.copyPageButton.click()
    await copyPageConfirmationPage.confirm()
    await expect(pageOverview.pageCopiedBanner).toBeVisible()

    await formPage.clickBackToAddEditPages()
    await openPage(page, 1)
    await pageOverview.copyPageButton.click()
    await copyPageConfirmationPage.verifyCopyDetails(
      1,
      HEADING,
      secondCopyHeading
    )
    await copyPageConfirmationPage.confirm()
    await expect(pageOverview.pageCopiedBanner).toBeVisible()

    await verifyPages(formPage, pageOverview, [
      HEADING,
      secondCopyHeading,
      COPY_HEADING,
      LAST_QUESTION
    ])
  })

  test('3.10.4 - the original and the copy are answered separately in the form', async ({
    page,
    pageOverview,
    copyPageConfirmationPage
  }) => {
    await pageOverview.copyPageButton.click()
    await copyPageConfirmationPage.confirm()
    await expect(pageOverview.pageCopiedBanner).toBeVisible()

    await page.goto(await getPreviewUrl(page))
    await answerPage(page, HEADING, QUESTION, 'Alex Smith')
    await answerPage(page, COPY_HEADING, QUESTION, 'Sam Jones')
    await answerPage(page, LAST_QUESTION, LAST_QUESTION, 'Farmer')

    await expect(
      page.getByRole('heading', { name: 'Check your answers' })
    ).toBeVisible()
    await expect(page.locator('main .govuk-summary-list__value')).toHaveText([
      'Alex Smith',
      'Sam Jones',
      'Farmer'
    ])
  })
})

test.describe('3.10 - Copy a page with a list', () => {
  test('3.10.5 - changing an option on the copy leaves the original as it was', async ({
    page,
    draftForm,
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    pageOverview,
    editQuestionPage,
    copyPageConfirmationPage
  }) => {
    const question = 'Which animals do you keep?'

    await expect(page).toHaveURL(draftForm.pagesUrl)
    await formPage.addNewPageButton.click()
    await selectPageTypePage.choosePageType('question')
    await selectQuestionTypePage.selectQuestionType('list')
    await selectQuestionTypePage.selectSubtype('checkboxes')
    await selectQuestionTypePage.clickSaveAndContinue()
    await editQuestionPage.questionInput.fill(question)
    await editQuestionPage.shortDescriptionInput.fill('animals kept')
    await editQuestionPage.addListItems(['Cattle', 'Sheep'])
    await editQuestionPage.clickSaveAndContinue()
    await pageOverview.verifySuccessBanner('Changes saved successfully')
    // A heading keeps the question's title the same on the copy
    await pageOverview.configurePageHeadingAndGuidance('Your animals', GUIDANCE)
    await pageOverview.saveChanges()
    await pageOverview.verifySuccessBanner('Changes saved successfully')
    const originalUrl = page.url()

    await pageOverview.copyPageButton.click()
    await copyPageConfirmationPage.confirm()
    await expect(pageOverview.pageCopiedBanner).toBeVisible()

    await pageOverview.clickChangeLinkForQuestionByName(question)
    await expect(editQuestionPage.listItems).toHaveText(['Cattle', 'Sheep'])
    await editQuestionPage.renameListItem('Sheep', 'Goats')
    await editQuestionPage.clickSaveAndContinue()
    await pageOverview.verifySuccessBanner('Changes saved successfully')
    await pageOverview.clickChangeLinkForQuestionByName(question)
    await expect(editQuestionPage.listItems).toHaveText(['Cattle', 'Goats'])

    await page.goto(originalUrl)
    await pageOverview.clickChangeLinkForQuestionByName(question)
    await expect(editQuestionPage.listItems).toHaveText(['Cattle', 'Sheep'])
  })
})

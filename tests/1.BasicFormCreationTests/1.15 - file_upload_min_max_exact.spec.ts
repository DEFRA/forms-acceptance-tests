import { test as baseTest, expect, type Page } from '@playwright/test'
import { FormPage } from '~/pages/FormPage.js'
import { SelectPageTypePage } from '~/pages/SelectPageTypePage.js'
import { SelectQuestionTypePage } from '~/pages/SelectQuestionTypePage.js'
import { PageOverview } from '~/pages/PageOverview.js'
import { EditQuestionPage } from '~/pages/EditQuestionPage.js'

/**
 * Covers the "Minimum file count", "Maximum file count" and "Exact file
 * count" additional settings of a file upload question.
 */

type MyFixtures = {
  formPage: FormPage
  selectPageTypePage: SelectPageTypePage
  selectQuestionTypePage: SelectQuestionTypePage
  pageOverview: PageOverview
  editQuestionPage: EditQuestionPage
}

type FileCounts = { min?: string; max?: string; exact?: string }

const QUESTION = 'Upload your proof of address'

const test = baseTest.extend<MyFixtures>({
  formPage: async ({ page }, use) => {
    const formPage = new FormPage(page)
    await formPage.goTo()
    const formName =
      'Automated test - Playwright form ' +
      Math.random().toString().substring(0, 10)
    await formPage.enterFormName(formName)
    await formPage.selectRadioOption('Environment Agency')
    await formPage.fillTeamDetails('Team A', 'test@test.gov.uk')
    await formPage.editDraft()
    await use(formPage)
  },

  selectPageTypePage: async ({ page }, use) => {
    await use(new SelectPageTypePage(page))
  },

  selectQuestionTypePage: async ({ page }, use) => {
    await use(new SelectQuestionTypePage(page))
  },

  pageOverview: async ({ page }, use) => {
    await use(new PageOverview(page))
  },

  editQuestionPage: async ({ page }, use) => {
    await use(new EditQuestionPage(page))
  }
})

test.beforeEach(
  async ({
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    pageOverview
  }) => {
    await formPage.addNewPageButton.click()
    await selectPageTypePage.choosePageType('question')
    await selectQuestionTypePage.selectQuestionType('fileUpload')
    await selectQuestionTypePage.clickSaveAndContinue()
    await formPage.createFileUpload(QUESTION, 'proof of address')
    await pageOverview.verifySuccessBanner('Changes saved successfully')
  }
)

// Applies to fixtures and hooks as well as the tests, so creating the form is
// not held to the 15 second global timeout
test.describe.configure({ timeout: 90_000 })

function errorSummary(page: Page) {
  // The designer's preview panel renders its own error summary, so only match
  // the one GOV.UK Frontend initialises for the page
  return page.locator('[data-module="govuk-error-summary"]')
}

async function openFileCountSettings(
  pageOverview: PageOverview,
  editQuestionPage: EditQuestionPage
) {
  await pageOverview.clickChangeLinkForQuestionByName(QUESTION)
  await editQuestionPage.expandAdditionalSettings()
}

async function saveFileCounts(
  counts: FileCounts,
  pageOverview: PageOverview,
  editQuestionPage: EditQuestionPage
) {
  await openFileCountSettings(pageOverview, editQuestionPage)
  await editQuestionPage.setFileCounts(counts)
  await editQuestionPage.clickSaveAndContinue()
}

test.describe('1.15 - File upload: "Minimum", "Maximum" and "Exact" file count in the designer', () => {
  test('1.15.1 - File upload: "Minimum" = 2 and "Maximum" = 4 are saved', async ({
    pageOverview,
    editQuestionPage
  }) => {
    await saveFileCounts({ min: '2', max: '4' }, pageOverview, editQuestionPage)
    await pageOverview.verifySuccessBanner('Changes saved successfully')

    await openFileCountSettings(pageOverview, editQuestionPage)
    await expect(editQuestionPage.minFilesInput).toHaveValue('2')
    await expect(editQuestionPage.maxFilesInput).toHaveValue('4')
    await expect(editQuestionPage.exactFilesInput).toHaveValue('')
  })

  test('1.15.2 - File upload: "Exact" = 3 is saved', async ({
    pageOverview,
    editQuestionPage
  }) => {
    await saveFileCounts({ exact: '3' }, pageOverview, editQuestionPage)
    await pageOverview.verifySuccessBanner('Changes saved successfully')

    await openFileCountSettings(pageOverview, editQuestionPage)
    await expect(editQuestionPage.exactFilesInput).toHaveValue('3')
    await expect(editQuestionPage.minFilesInput).toHaveValue('')
    await expect(editQuestionPage.maxFilesInput).toHaveValue('')
  })

  test('1.15.3 - File upload: "Minimum" = 0 and "Maximum" = 26 are out of range', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveFileCounts(
      { min: '0', max: '26' },
      pageOverview,
      editQuestionPage
    )

    await expect(errorSummary(page)).toContainText(
      'Minimum file count must be a whole number between 1 and 25'
    )
    await expect(errorSummary(page)).toContainText(
      'Maximum file count must be a whole number between 1 and 25'
    )
  })

  test('1.15.4 - File upload: "Exact" = 26 is out of range', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveFileCounts({ exact: '26' }, pageOverview, editQuestionPage)

    await expect(errorSummary(page)).toContainText(
      'Exact file count must be a whole number between 1 and 25'
    )
  })

  test('1.15.5 - File upload: "Minimum" = 4 is rejected when "Maximum" = 2', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveFileCounts({ min: '4', max: '2' }, pageOverview, editQuestionPage)

    await expect(errorSummary(page)).toContainText(
      'The minimum number of files you accept cannot be greater than the maximum'
    )
  })

  test('1.15.6 - File upload: "Exact" cannot be set together with "Minimum"', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveFileCounts(
      { min: '1', exact: '2' },
      pageOverview,
      editQuestionPage
    )

    await expect(errorSummary(page)).toContainText(
      'Enter an exact amount or choose the minimum and maximum range allowed'
    )
  })
})

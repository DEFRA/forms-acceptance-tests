import { test as baseTest, expect, type Page } from '@playwright/test'
import { FormPage } from '~/pages/FormPage.js'
import { SelectPageTypePage } from '~/pages/SelectPageTypePage.js'
import { SelectQuestionTypePage } from '~/pages/SelectQuestionTypePage.js'
import { PageOverview } from '~/pages/PageOverview.js'
import { EditQuestionPage } from '~/pages/EditQuestionPage.js'
import { getPreviewUrl } from '~/tests/utils/preview.js'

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

const UPLOAD_FILE = 'test-data/test_upload.txt'
const MAX_FILES_REACHED =
  'You have reached the maximum number of files. Please remove a file to upload more.'

function uploadedRows(page: Page) {
  return page.locator('#uploadedFilesContainer .govuk-summary-list__row')
}

/**
 * Uploads one file and waits until it has finished uploading and scanning,
 * so a following Continue isn't rejected as "not fully uploaded"
 */
async function uploadFile(page: Page) {
  const finished = uploadedRows(page).filter({
    has: page.locator('.govuk-tag', { hasText: 'Uploaded' })
  })
  const before = await finished.count()

  await page.locator('input[type="file"]').setInputFiles(UPLOAD_FILE)

  // Without JavaScript the upload needs the button; with it, choosing a file
  // starts the upload and the button stays hidden
  const uploadButton = page.getByRole('button', { name: 'Upload file' })
  if (await uploadButton.isVisible()) {
    await uploadButton.click()
  }

  await expect(finished).toHaveCount(before + 1, { timeout: 30_000 })
}

async function openPreview(
  page: Page,
  counts: FileCounts,
  pageOverview: PageOverview,
  editQuestionPage: EditQuestionPage
) {
  await saveFileCounts(counts, pageOverview, editQuestionPage)
  await pageOverview.verifySuccessBanner('Changes saved successfully')
  await page.goto(await getPreviewUrl(page))
}

async function continueAndExpectNextPage(page: Page) {
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(errorSummary(page)).toBeHidden()
  await expect(page.getByRole('heading', { name: QUESTION })).toBeHidden()
}

test.describe('1.15 - File upload: file counts are enforced when filling in the form', () => {
  test('1.15.7 - File upload in the form: with "Minimum" = 2, 1 file is rejected and 2 files continue', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await openPreview(page, { min: '2' }, pageOverview, editQuestionPage)

    await uploadFile(page)
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(errorSummary(page)).toContainText(
      'You must upload 2 files or more'
    )

    await uploadFile(page)
    await expect(uploadedRows(page)).toHaveCount(2)
    await continueAndExpectNextPage(page)
  })

  test('1.15.8 - File upload in the form: with "Maximum" = 2, a 3rd file cannot be uploaded and 2 files continue', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await openPreview(page, { max: '2' }, pageOverview, editQuestionPage)

    await uploadFile(page)
    await expect(page.getByText(MAX_FILES_REACHED)).toBeHidden()
    await uploadFile(page)
    await expect(uploadedRows(page)).toHaveCount(2)

    await expect(page.getByText(MAX_FILES_REACHED)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Upload file' })).toHaveCount(
      0
    )

    // "Choose file" is still shown, but its form no longer posts to the
    // uploader, so a 3rd file is never added
    const fileInput = page.locator('input[type="file"]')
    await expect(
      page.locator('form').filter({ has: fileInput })
    ).toHaveAttribute('action', '#')
    await fileInput.setInputFiles(UPLOAD_FILE)
    await page.reload()
    await expect(uploadedRows(page)).toHaveCount(2)

    await continueAndExpectNextPage(page)
  })

  test('1.15.9 - File upload in the form: with "Exact" = 2, 1 file is rejected and 2 files continue', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await openPreview(page, { exact: '2' }, pageOverview, editQuestionPage)

    await uploadFile(page)
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(errorSummary(page)).toContainText(
      'You must upload exactly 2 files'
    )

    await uploadFile(page)
    await expect(uploadedRows(page)).toHaveCount(2)
    await continueAndExpectNextPage(page)
  })

  test('1.15.10 - File upload in the form: with "Exact" = 2, 3 files are rejected', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await openPreview(page, { exact: '2' }, pageOverview, editQuestionPage)

    await uploadFile(page)
    await uploadFile(page)
    await uploadFile(page)
    await expect(uploadedRows(page)).toHaveCount(3)

    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(errorSummary(page)).toContainText(
      'You must upload exactly 2 files'
    )
  })
})

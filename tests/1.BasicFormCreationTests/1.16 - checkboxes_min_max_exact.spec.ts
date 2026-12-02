import { test as baseTest, expect, type Page } from '@playwright/test'
import { FormPage } from '~/pages/FormPage.js'
import { SelectPageTypePage } from '~/pages/SelectPageTypePage.js'
import { SelectQuestionTypePage } from '~/pages/SelectQuestionTypePage.js'
import { PageOverview } from '~/pages/PageOverview.js'
import { EditQuestionPage } from '~/pages/EditQuestionPage.js'
import { getPreviewUrl } from '~/tests/utils/preview.js'

/**
 * Covers the "Minimum items", "Maximum items" and "Exact items" additional
 * settings of a checkboxes question.
 */

type MyFixtures = {
  formPage: FormPage
  selectPageTypePage: SelectPageTypePage
  selectQuestionTypePage: SelectQuestionTypePage
  pageOverview: PageOverview
  editQuestionPage: EditQuestionPage
}

type CheckCounts = { min?: string; max?: string; exact?: string }

const QUESTION = 'Which animals do you keep?'
const ITEMS = ['Cattle', 'Sheep', 'Pigs', 'Goats']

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
    pageOverview,
    editQuestionPage
  }) => {
    await formPage.addNewPageButton.click()
    await selectPageTypePage.choosePageType('question')
    await selectQuestionTypePage.selectQuestionType('list')
    await selectQuestionTypePage.selectSubtype('checkboxes')
    await selectQuestionTypePage.clickSaveAndContinue()

    await editQuestionPage.questionInput.fill(QUESTION)
    await editQuestionPage.shortDescriptionInput.fill('animals kept')
    await editQuestionPage.addListItems(ITEMS)
    await editQuestionPage.clickSaveAndContinue()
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

async function openCheckCountSettings(
  pageOverview: PageOverview,
  editQuestionPage: EditQuestionPage
) {
  await pageOverview.clickChangeLinkForQuestionByName(QUESTION)
  await editQuestionPage.expandAdditionalSettings()
}

async function saveCheckCounts(
  counts: CheckCounts,
  pageOverview: PageOverview,
  editQuestionPage: EditQuestionPage
) {
  await openCheckCountSettings(pageOverview, editQuestionPage)
  await editQuestionPage.setCheckCounts(counts)
  await editQuestionPage.clickSaveAndContinue()
}

test.describe('1.16 - Checkboxes: "Minimum", "Maximum" and "Exact" items in the designer', () => {
  test('1.16.1 - Checkboxes: "Minimum" = 2 and "Maximum" = 3 are saved', async ({
    pageOverview,
    editQuestionPage
  }) => {
    await saveCheckCounts(
      { min: '2', max: '3' },
      pageOverview,
      editQuestionPage
    )
    await pageOverview.verifySuccessBanner('Changes saved successfully')

    await openCheckCountSettings(pageOverview, editQuestionPage)
    await expect(editQuestionPage.minChecksInput).toHaveValue('2')
    await expect(editQuestionPage.maxChecksInput).toHaveValue('3')
    await expect(editQuestionPage.exactChecksInput).toHaveValue('')
  })

  test('1.16.2 - Checkboxes: "Exact" = 2 is saved', async ({
    pageOverview,
    editQuestionPage
  }) => {
    await saveCheckCounts({ exact: '2' }, pageOverview, editQuestionPage)
    await pageOverview.verifySuccessBanner('Changes saved successfully')

    await openCheckCountSettings(pageOverview, editQuestionPage)
    await expect(editQuestionPage.exactChecksInput).toHaveValue('2')
    await expect(editQuestionPage.minChecksInput).toHaveValue('')
    await expect(editQuestionPage.maxChecksInput).toHaveValue('')
  })

  test('1.16.3 - Checkboxes: "Minimum" = 1 and "Maximum" = 1 are below the floor of 2', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveCheckCounts(
      { min: '1', max: '1' },
      pageOverview,
      editQuestionPage
    )

    await expect(errorSummary(page)).toContainText(
      'Minimum number of checkboxes must be a whole number greater than or equal to 2'
    )
    await expect(errorSummary(page)).toContainText(
      'Maximum number of checkboxes must be a whole number greater than or equal to 2'
    )
  })

  test('1.16.4 - Checkboxes: "Exact" = 1 is below the floor of 2', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveCheckCounts({ exact: '1' }, pageOverview, editQuestionPage)

    await expect(errorSummary(page)).toContainText(
      'Exact number of checkboxes must be a whole number greater than or equal to 2'
    )
  })

  test('1.16.5 - Checkboxes: "Minimum" = 3 is rejected when "Maximum" = 2', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveCheckCounts(
      { min: '3', max: '2' },
      pageOverview,
      editQuestionPage
    )

    await expect(errorSummary(page)).toContainText(
      'Minimum number of checkboxes cannot be greater than the maximum'
    )
  })

  test('1.16.6 - Checkboxes: "Exact" cannot be set together with "Minimum"', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveCheckCounts(
      { min: '2', exact: '3' },
      pageOverview,
      editQuestionPage
    )

    await expect(errorSummary(page)).toContainText(
      'Enter an exact amount or choose the minimum and maximum range allowed'
    )
  })
})

async function openPreview(
  page: Page,
  counts: CheckCounts,
  pageOverview: PageOverview,
  editQuestionPage: EditQuestionPage
) {
  await saveCheckCounts(counts, pageOverview, editQuestionPage)
  await pageOverview.verifySuccessBanner('Changes saved successfully')
  await page.goto(await getPreviewUrl(page))
  await expect(page.getByRole('group', { name: QUESTION })).toBeVisible()
}

/** Makes exactly the first `count` items the ticked ones */
async function tickFirst(page: Page, count: number) {
  for (const [index, item] of ITEMS.entries()) {
    await page
      .getByRole('checkbox', { name: item, exact: true })
      .setChecked(index < count)
  }
}

async function continueAndExpectError(page: Page, message: string) {
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(errorSummary(page)).toContainText(message)
}

async function continueAndExpectNextPage(page: Page) {
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(errorSummary(page)).toBeHidden()
  // Check answers repeats the question text, so look for the checkboxes
  await expect(
    page.getByRole('checkbox', { name: ITEMS[0], exact: true })
  ).toBeHidden()
}

test.describe('1.16 - Checkboxes: item counts are enforced when filling in the form', () => {
  test('1.16.7 - Checkboxes in the form: with "Minimum" = 2, 1 item is rejected and 2 items continue', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await openPreview(page, { min: '2' }, pageOverview, editQuestionPage)

    await tickFirst(page, 1)
    await continueAndExpectError(
      page,
      'Select at least 2 options from the list'
    )

    await tickFirst(page, 2)
    await continueAndExpectNextPage(page)
  })

  test('1.16.8 - Checkboxes in the form: with "Maximum" = 2, 3 items are rejected and 2 items continue', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await openPreview(page, { max: '2' }, pageOverview, editQuestionPage)

    await tickFirst(page, 3)
    await continueAndExpectError(
      page,
      'Only 2 options can be selected from the list'
    )

    await tickFirst(page, 2)
    await continueAndExpectNextPage(page)
  })

  test('1.16.9 - Checkboxes in the form: with "Exact" = 2, 1 and 3 items are rejected and 2 items continue', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await openPreview(page, { exact: '2' }, pageOverview, editQuestionPage)

    await tickFirst(page, 1)
    await continueAndExpectError(page, 'Select only 2 options from the list')

    await tickFirst(page, 3)
    await continueAndExpectError(page, 'Select only 2 options from the list')

    await tickFirst(page, 2)
    await continueAndExpectNextPage(page)
  })
})

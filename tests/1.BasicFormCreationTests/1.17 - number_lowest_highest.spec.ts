import { test as baseTest, expect, type Page } from '@playwright/test'
import { FormPage } from '~/pages/FormPage.js'
import { SelectPageTypePage } from '~/pages/SelectPageTypePage.js'
import { SelectQuestionTypePage } from '~/pages/SelectQuestionTypePage.js'
import { PageOverview } from '~/pages/PageOverview.js'
import { EditQuestionPage } from '~/pages/EditQuestionPage.js'
import { getPreviewUrl } from '~/tests/utils/preview.js'

/**
 * Covers the "Lowest number users can enter" and "Highest number users can
 * enter" additional settings of a numbers only question.
 */

type MyFixtures = {
  formPage: FormPage
  selectPageTypePage: SelectPageTypePage
  selectQuestionTypePage: SelectQuestionTypePage
  pageOverview: PageOverview
  editQuestionPage: EditQuestionPage
}

type NumberRange = { lowest?: string; highest?: string }

const QUESTION = 'How many cattle do you keep?'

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
    await selectQuestionTypePage.selectQuestionType('writtenAnswer')
    await selectQuestionTypePage.selectSubtype('numbersOnly')
    await selectQuestionTypePage.clickSaveAndContinue()
    await formPage.createWrittenAnswer(QUESTION, 'cattle kept')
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

async function openNumberSettings(
  pageOverview: PageOverview,
  editQuestionPage: EditQuestionPage
) {
  await pageOverview.clickChangeLinkForQuestionByName(QUESTION)
  await editQuestionPage.expandAdditionalSettings()
}

async function saveNumberRange(
  range: NumberRange,
  pageOverview: PageOverview,
  editQuestionPage: EditQuestionPage
) {
  await openNumberSettings(pageOverview, editQuestionPage)
  await editQuestionPage.setNumberRange(range)
  await editQuestionPage.clickSaveAndContinue()
}

test.describe('1.17 - Numbers only: "Lowest" and "Highest" number in the designer', () => {
  test('1.17.1 - Numbers only: "Lowest" = 10 and "Highest" = 100 are saved', async ({
    pageOverview,
    editQuestionPage
  }) => {
    await saveNumberRange(
      { lowest: '10', highest: '100' },
      pageOverview,
      editQuestionPage
    )
    await pageOverview.verifySuccessBanner('Changes saved successfully')

    await openNumberSettings(pageOverview, editQuestionPage)
    await expect(editQuestionPage.lowestNumberInput).toHaveValue('10')
    await expect(editQuestionPage.highestNumberInput).toHaveValue('100')
  })

  test('1.17.2 - Numbers only: a negative "Lowest" = -10 and "Highest" = 0 are saved', async ({
    pageOverview,
    editQuestionPage
  }) => {
    await saveNumberRange(
      { lowest: '-10', highest: '0' },
      pageOverview,
      editQuestionPage
    )
    await pageOverview.verifySuccessBanner('Changes saved successfully')

    await openNumberSettings(pageOverview, editQuestionPage)
    await expect(editQuestionPage.lowestNumberInput).toHaveValue('-10')
    await expect(editQuestionPage.highestNumberInput).toHaveValue('0')
  })

  test('1.17.3 - Numbers only: decimal "Lowest" and "Highest" are rejected', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveNumberRange(
      { lowest: '1.5', highest: '2.5' },
      pageOverview,
      editQuestionPage
    )

    await expect(errorSummary(page)).toContainText(
      'Lowest number must be a whole number'
    )
    await expect(errorSummary(page)).toContainText(
      'Highest number must be a whole number'
    )
  })

  test('1.17.4 - Numbers only: text in "Lowest" and "Highest" is rejected', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveNumberRange(
      { lowest: 'ten', highest: 'hundred' },
      pageOverview,
      editQuestionPage
    )

    await expect(errorSummary(page)).toContainText(
      'Lowest number must be a whole number'
    )
    await expect(errorSummary(page)).toContainText(
      'Highest number must be a whole number'
    )
  })

  test('1.17.5 - Numbers only: "Lowest" = 100 is rejected when "Highest" = 10', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveNumberRange(
      { lowest: '100', highest: '10' },
      pageOverview,
      editQuestionPage
    )

    await expect(errorSummary(page)).toContainText(
      'Lowest number cannot be more than the highest number'
    )
  })
})

async function openPreview(
  page: Page,
  range: NumberRange,
  pageOverview: PageOverview,
  editQuestionPage: EditQuestionPage
) {
  await saveNumberRange(range, pageOverview, editQuestionPage)
  await pageOverview.verifySuccessBanner('Changes saved successfully')
  await page.goto(await getPreviewUrl(page))
  await expect(answerInput(page)).toBeVisible()
}

function answerInput(page: Page) {
  return page.getByRole('textbox', { name: QUESTION })
}

async function answerAndExpectError(
  page: Page,
  value: string,
  message: string
) {
  await answerInput(page).fill(value)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(errorSummary(page)).toContainText(message)
}

async function answerAndExpectNextPage(page: Page, value: string) {
  await answerInput(page).fill(value)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(errorSummary(page)).toBeHidden()
  // Check answers repeats the question text, so look for the input
  await expect(answerInput(page)).toBeHidden()
}

test.describe('1.17 - Numbers only: the range is enforced when filling in the form', () => {
  test('1.17.6 - Numbers only in the form: with "Lowest" = 10, 9 is rejected and 10 continues', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await openPreview(page, { lowest: '10' }, pageOverview, editQuestionPage)

    await answerAndExpectError(page, '9', 'must be 10 or higher')
    await answerAndExpectNextPage(page, '10')
  })

  test('1.17.7 - Numbers only in the form: with "Highest" = 100, 101 is rejected and 100 continues', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await openPreview(page, { highest: '100' }, pageOverview, editQuestionPage)

    await answerAndExpectError(page, '101', 'must be 100 or lower')
    await answerAndExpectNextPage(page, '100')
  })

  test('1.17.8 - Numbers only in the form: with "Lowest" = -10 and "Highest" = 0, -11 and 1 are rejected and -10 continues', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await openPreview(
      page,
      { lowest: '-10', highest: '0' },
      pageOverview,
      editQuestionPage
    )

    await answerAndExpectError(page, '-11', 'must be -10 or higher')
    await answerAndExpectError(page, '1', 'must be 0 or lower')
    await answerAndExpectNextPage(page, '-10')
  })
})

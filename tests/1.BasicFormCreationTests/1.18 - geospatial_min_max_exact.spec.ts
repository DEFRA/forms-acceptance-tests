import { test as baseTest, expect, type Page } from '@playwright/test'
import { FormPage } from '~/pages/FormPage.js'
import { SelectPageTypePage } from '~/pages/SelectPageTypePage.js'
import { SelectQuestionTypePage } from '~/pages/SelectQuestionTypePage.js'
import { PageOverview } from '~/pages/PageOverview.js'
import { EditQuestionPage } from '~/pages/EditQuestionPage.js'
import { getPreviewUrl } from '~/tests/utils/preview.js'

/**
 * Covers the "Minimum items", "Maximum items" and "Exact items" additional
 * settings of an "area, line or points on a map" question, which count the
 * features a user defines.
 */

type MyFixtures = {
  formPage: FormPage
  selectPageTypePage: SelectPageTypePage
  selectQuestionTypePage: SelectQuestionTypePage
  pageOverview: PageOverview
  editQuestionPage: EditQuestionPage
}

type FeatureCounts = { min?: string; max?: string; exact?: string }

const QUESTION = 'Add the locations of your barns'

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
    await selectQuestionTypePage.selectQuestionType('location')
    await selectQuestionTypePage.selectSubtype('areaOrPointsOnMap')
    await selectQuestionTypePage.clickSaveAndContinue()
    await formPage.createWrittenAnswer(QUESTION, 'barn locations')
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

async function openFeatureCountSettings(
  pageOverview: PageOverview,
  editQuestionPage: EditQuestionPage
) {
  await pageOverview.clickChangeLinkForQuestionByName(QUESTION)
  await editQuestionPage.expandAdditionalSettings()
}

async function saveFeatureCounts(
  counts: FeatureCounts,
  pageOverview: PageOverview,
  editQuestionPage: EditQuestionPage
) {
  await openFeatureCountSettings(pageOverview, editQuestionPage)
  await editQuestionPage.setFeatureCounts(counts)
  await editQuestionPage.clickSaveAndContinue()
}

test.describe('1.18 - Map: "Minimum", "Maximum" and "Exact" features in the designer', () => {
  test('1.18.1 - Map: "Minimum" = 1 and "Maximum" = 3 are saved', async ({
    pageOverview,
    editQuestionPage
  }) => {
    await saveFeatureCounts(
      { min: '1', max: '3' },
      pageOverview,
      editQuestionPage
    )
    await pageOverview.verifySuccessBanner('Changes saved successfully')

    await openFeatureCountSettings(pageOverview, editQuestionPage)
    await expect(editQuestionPage.minChecksInput).toHaveValue('1')
    await expect(editQuestionPage.maxChecksInput).toHaveValue('3')
    await expect(editQuestionPage.exactChecksInput).toHaveValue('')
  })

  test('1.18.2 - Map: "Exact" = 2 is saved', async ({
    pageOverview,
    editQuestionPage
  }) => {
    await saveFeatureCounts({ exact: '2' }, pageOverview, editQuestionPage)
    await pageOverview.verifySuccessBanner('Changes saved successfully')

    await openFeatureCountSettings(pageOverview, editQuestionPage)
    await expect(editQuestionPage.exactChecksInput).toHaveValue('2')
    await expect(editQuestionPage.minChecksInput).toHaveValue('')
    await expect(editQuestionPage.maxChecksInput).toHaveValue('')
  })

  test('1.18.3 - Map: "Minimum" = 0 and "Maximum" = 0 are below the floor of 1', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveFeatureCounts(
      { min: '0', max: '0' },
      pageOverview,
      editQuestionPage
    )

    await expect(errorSummary(page)).toContainText(
      'Minimum number of features must be a whole number greater than or equal to 1'
    )
    await expect(errorSummary(page)).toContainText(
      'Maximum number of features must be a whole number greater than or equal to 1'
    )
  })

  test('1.18.4 - Map: "Exact" = 0 is below the floor of 1', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveFeatureCounts({ exact: '0' }, pageOverview, editQuestionPage)

    await expect(errorSummary(page)).toContainText(
      'Exact number of features must be a whole number greater than or equal to 1'
    )
  })

  test('1.18.5 - Map: "Minimum" = 3 is rejected when "Maximum" = 2', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveFeatureCounts(
      { min: '3', max: '2' },
      pageOverview,
      editQuestionPage
    )

    await expect(errorSummary(page)).toContainText(
      'Minimum number of features cannot be greater than the maximum'
    )
  })

  test('1.18.6 - Map: "Exact" cannot be set together with "Minimum"', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await saveFeatureCounts(
      { min: '1', exact: '2' },
      pageOverview,
      editQuestionPage
    )

    await expect(errorSummary(page)).toContainText(
      'Enter an exact amount or choose the minimum and maximum range allowed'
    )
  })
})

/** Builds `count` point features spread across England */
function pointFeatures(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `seed-point-${index + 1}`,
    type: 'Feature',
    // The map fills in the grid references when a user draws, and the runner
    // requires them
    properties: {
      description: `Barn ${index + 1}`,
      coordinateGridReference: 'SJ 71535 45435',
      centroidGridReference: 'SJ 71535 45435'
    },
    geometry: {
      type: 'Point',
      coordinates: [-2.4 + index * 0.1, 53.0 + index * 0.1]
    }
  }))
}

async function closeMapHelpOverlay(page: Page) {
  const overlay = page.getByRole('dialog', { name: 'How to use this map' })
  // The map can open its help after the page has loaded, so keep closing it
  // until it stays closed
  await expect(async () => {
    if (await overlay.isVisible()) {
      await overlay
        .getByRole('button', { name: 'Close How to use this map' })
        .click({ force: true })
    }
    await expect(overlay).toBeHidden({ timeout: 1_000 })
  }).toPass({ timeout: 15_000 })
}

async function openPreview(
  page: Page,
  counts: FeatureCounts,
  pageOverview: PageOverview,
  editQuestionPage: EditQuestionPage
) {
  await saveFeatureCounts(counts, pageOverview, editQuestionPage)
  await pageOverview.verifySuccessBanner('Changes saved successfully')
  await page.setViewportSize({ width: 1440, height: 1400 })
  await page.goto(await getPreviewUrl(page))
  await expect(page.getByRole('heading', { name: QUESTION })).toBeVisible()
}

/**
 * Drawing on the map isn't reliable in a test, so write the features into
 * the GeoJSON textarea the map keeps in step with, as 1.08 does. Waits for the
 * map to load first so it doesn't overwrite them.
 */
async function defineFeatures(page: Page, count: number) {
  await expect(page.locator('#geospatialmap_0-btn-add-point')).toBeVisible()
  await closeMapHelpOverlay(page)

  const textarea = page.locator('textarea').first()
  await textarea.evaluate((element, features) => {
    const field = element as HTMLTextAreaElement
    field.value = JSON.stringify(features)
    field.dispatchEvent(new Event('input', { bubbles: true }))
    field.dispatchEvent(new Event('change', { bubbles: true }))
  }, pointFeatures(count))

  await expect
    .poll(async () => (JSON.parse(await textarea.inputValue()) as []).length)
    .toBe(count)
}

async function continueAndExpectError(page: Page, message: string) {
  await page.getByRole('button', { name: 'Continue' }).click({ force: true })
  await expect(errorSummary(page)).toContainText(message)
}

async function continueAndExpectNextPage(page: Page, count: number) {
  await page.getByRole('button', { name: 'Continue' }).click({ force: true })
  await expect(errorSummary(page)).toBeHidden()
  await expect(page).toHaveURL(/\/summary(?:#|\?|$)/)
  await expect(page.getByText(`Added ${count} locations`)).toBeVisible()
}

test.describe('1.18 - Map: feature counts are enforced when filling in the form', () => {
  test('1.18.7 - Map in the form: with "Minimum" = 2, 1 feature is rejected and 2 features continue', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await openPreview(page, { min: '2' }, pageOverview, editQuestionPage)

    await defineFeatures(page, 1)
    await continueAndExpectError(page, 'Define at least 2 features')

    await defineFeatures(page, 2)
    await continueAndExpectNextPage(page, 2)
  })

  test('1.18.8 - Map in the form: with "Maximum" = 2, 3 features are rejected and 2 features continue', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await openPreview(page, { max: '2' }, pageOverview, editQuestionPage)

    await defineFeatures(page, 3)
    await continueAndExpectError(page, 'Only 2 features can be defined')

    await defineFeatures(page, 2)
    await continueAndExpectNextPage(page, 2)
  })

  test('1.18.9 - Map in the form: with "Exact" = 2, 1 and 3 features are rejected and 2 features continue', async ({
    page,
    pageOverview,
    editQuestionPage
  }) => {
    await openPreview(page, { exact: '2' }, pageOverview, editQuestionPage)

    await defineFeatures(page, 1)
    await continueAndExpectError(page, 'Define exactly 2 features')

    await defineFeatures(page, 3)
    await continueAndExpectError(page, 'Define exactly 2 features')

    await defineFeatures(page, 2)
    await continueAndExpectNextPage(page, 2)
  })
})

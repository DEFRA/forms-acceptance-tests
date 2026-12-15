import { expect, test, type Page, type TestInfo } from '@playwright/test'

import { FormPage } from '~/pages/FormPage.js'
import { SelectPageTypePage } from '~/pages/SelectPageTypePage.js'
import { createDraftForm, uniqueName } from '~/tests/utils/forms.js'
import {
  completeFormDetailsForPublishing,
  makeDraftLive
} from '~/tests/utils/publish.js'

/**
 * Creates a live form with the draft version deleted and returns the slug and live form URL.
 *
 * NOTE: The form that's created is published, draft created and that draft version deleted (which
 * currently results in a different state to just publishing the form).
 * @param page - The Playwright page object.
 * @returns A promise that resolves to an object containing the form slug and live form URL.
 */
async function createAndPublishForm(
  page: Page,
  testInfo: TestInfo
): Promise<{ slug: string; liveFormUrl: string }> {
  const { slug, overviewUrl } = await createDraftForm(
    page,
    uniqueName('Live-only form test'),
    testInfo
  )

  // Add a question page (required to publish)
  await page.getByRole('button', { name: 'Add new page' }).click()
  await new SelectPageTypePage(page).choosePageType('question')
  await new FormPage(page).addNewQuestionPage('What is your name?', 'Your name')

  await completeFormDetailsForPublishing(page, slug)
  await makeDraftLive(page, slug)
  await expect(page).toHaveURL(overviewUrl)
  await expect(page.getByText('Live', { exact: true }).first()).toBeVisible()

  // Create a new draft from the live form, then immediately delete it so the
  // form ends up in the "live only, no draft" state that these tests target
  await page.getByRole('button', { name: 'Create draft to edit' }).click()
  await page.waitForURL('**/library/**')
  await page.getByRole('link', { name: 'Delete draft' }).click()
  await page.waitForURL('**/delete-draft**')
  await page.getByRole('button', { name: 'Delete draft' }).click()
  await page.waitForURL('**/library')
  await page.goto(`/library/${slug}`)

  const liveLink = page
    .locator('a[href*="/form/"]:not([href*="/preview/"])')
    .first()
  await expect(liveLink).toBeVisible()
  const href = await liveLink.getAttribute('href')
  if (!href) {
    throw new Error('Expected live form link to have an href')
  }

  return { slug, liveFormUrl: href }
}

/**
 * Tests the behavior of a form that is published without a draft version to ensure:
 * - The responses page in Designer loads without a draft version.
 * - The privacy policy page in Runner loads without a draft version.
 */
test.describe.serial('1.10 - Published form (live only, no draft)', () => {
  let formSlug: string
  let liveFormUrl: string

  test('1.10.1 - responses page should load for a live-only form', async ({
    page
  }, testInfo) => {
    test.setTimeout(120_000)

    const result = await createAndPublishForm(page, testInfo)
    formSlug = result.slug
    liveFormUrl = result.liveFormUrl

    const response = await page.goto(`/library/${formSlug}/editor-v2/responses`)
    expect(response?.status()).not.toBe(404)
    const heading = page.getByRole('heading', { level: 1 })
    await expect(heading).toBeVisible()
    await expect(heading).not.toHaveText(/page not found/i)
  })

  test('1.10.2 - Privacy footer link should load in the runner for a live-only form', async ({
    page
  }) => {
    await page.goto(liveFormUrl)

    // The Privacy link is in the footer on all runner pages; clicking it on a
    // live-only form (no draft) previously caused a server error due to Runner attempting
    // to obtain the draft form definition.
    const [response] = await Promise.all([
      page.waitForResponse((resp) => resp.url().includes('/privacy')),
      page.getByRole('link', { name: 'Privacy' }).click()
    ])

    expect(response?.status()).not.toBe(404)
    const heading = page.getByRole('heading', { level: 1 })
    await expect(heading).toBeVisible()
    await expect(heading).not.toHaveText(/page not found/i)
  })
})

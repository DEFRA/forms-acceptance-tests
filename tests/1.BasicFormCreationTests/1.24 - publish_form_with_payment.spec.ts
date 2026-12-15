import { test, expect, type Page } from '@playwright/test'

import {
  MASKED_KEY,
  PAYMENT_LIVE_API_KEY_PENDING_SECRET,
  PAYMENT_LIVE_API_KEY_SECRET,
  PAYMENT_TEST_API_KEY_SECRET,
  addPaymentQuestion,
  addShortAnswerPage,
  createDraftForm,
  deletePaymentPage,
  errorSummary,
  fillAndSavePayment,
  getFormId,
  openPaymentQuestion,
  paymentFields,
  secretExists,
  seedPendingLiveKey
} from '~/tests/utils/payment.js'
import {
  completeFormDetailsForPublishing,
  makeDraftLive
} from '~/tests/utils/publish.js'

/**
 * Covers publishing a form that takes payments: a live API key is required,
 * the pending live key becomes the live key on publish, a live form keeps
 * needing one, and removing the payment question removes the live key on the
 * next publish.
 *
 * No real live key is available, so the pending live key is stored straight in
 * forms-manager (MANAGER_BASE_URL, default http://localhost:3001). The tests
 * share one form and run in order.
 */

// Each test takes 2s or less, so the 15s global timeout is enough. The shared
// setup (form, pages, publishing details) takes about 12s locally and is given
// more time below
test.describe.configure({ mode: 'serial' })

const PENDING_BANNER =
  'Republish the form to use the updated live API key. Contact the Defra Forms team if you don’t have permission to publish forms.'

test.describe('1.24 - Publishing a form with a payment question', () => {
  let page: Page
  let slug: string
  let formId: string
  let pagesUrl: string
  let paymentPageUrl: string

  test.beforeAll(async ({ browser }, testInfo) => {
    test.setTimeout(30_000)

    // A page made here does not get the project's sign-in state or base URL
    const { storageState, baseURL } = testInfo.project.use
    page = await browser.newPage({ storageState, baseURL })
    ;({ slug, pagesUrl } = await createDraftForm(page, 'Payment publish'))
    await addShortAnswerPage(page, pagesUrl)
    paymentPageUrl = await addPaymentQuestion(page, pagesUrl)
    await completeFormDetailsForPublishing(page, slug)
    formId = await getFormId(slug)
  })

  test.afterAll(async () => {
    await page.close()
  })

  test('1.24.1 - a form with a payment question cannot go live without a live API key', async () => {
    await makeDraftLive(page, slug)

    await expect(page).toHaveURL(/\/make-draft-live/)
    await expect(errorSummary(page)).toContainText(
      'You must add a valid live payment API key before you make this form live.'
    )
  })

  test('1.24.2 - with a pending live key the form goes live and the key becomes the live key', async () => {
    await seedPendingLiveKey(formId)
    await page.goto(`/library/${slug}`)
    await expect(page.getByText(PENDING_BANNER, { exact: true })).toBeVisible()

    await makeDraftLive(page, slug)

    await expect(page).toHaveURL(new RegExp(`/library/${slug}$`))
    await expect(
      page.getByText('This form is now live', { exact: true })
    ).toBeVisible()
    await expect(page.getByText(PENDING_BANNER, { exact: true })).toHaveCount(0)

    expect(await secretExists(formId, PAYMENT_LIVE_API_KEY_SECRET)).toBe(true)
    expect(
      await secretExists(formId, PAYMENT_LIVE_API_KEY_PENDING_SECRET)
    ).toBe(false)
  })

  test('1.24.3 - the new draft shows the live key in use, not pending', async () => {
    await page.getByRole('button', { name: 'Create draft to edit' }).click()
    await page.waitForURL(`**/library/${slug}`)

    await openPaymentQuestion(page, paymentPageUrl)
    const fields = paymentFields(page)
    await expect(fields.liveKey).toHaveValue(MASKED_KEY)
    await expect(fields.liveKey).toBeDisabled()
    await expect(page.getByText(/Live API key:\s*Added on \d/)).toBeVisible()
    await expect(page.getByText(/Pending API key/)).toHaveCount(0)
  })

  test('1.24.4 - a live form cannot save its payment question without a live key', async () => {
    await openPaymentQuestion(page, paymentPageUrl)
    await paymentFields(page).clearLiveKeyLink.click()
    await fillAndSavePayment(page, { liveKey: '' })

    await expect(errorSummary(page)).toContainText(
      'Enter a live API key. Forms live on GOV.UK must have a live API key'
    )
    // The live key in use is untouched
    expect(await secretExists(formId, PAYMENT_LIVE_API_KEY_SECRET)).toBe(true)
  })

  test('1.24.5 - removing the payment question keeps the live key until the form is republished', async () => {
    await deletePaymentPage(page, paymentPageUrl)

    expect(await secretExists(formId, PAYMENT_TEST_API_KEY_SECRET)).toBe(false)
    // The live form still takes payments, so its key stays
    expect(await secretExists(formId, PAYMENT_LIVE_API_KEY_SECRET)).toBe(true)

    await makeDraftLive(page, slug)
    await expect(
      page.getByText('This form is now live', { exact: true })
    ).toBeVisible()

    expect(await secretExists(formId, PAYMENT_LIVE_API_KEY_SECRET)).toBe(false)
  })
})

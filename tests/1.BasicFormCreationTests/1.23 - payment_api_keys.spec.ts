import { test, expect } from '@playwright/test'

import {
  MASKED_KEY,
  PAYMENT_LIVE_API_KEY_PENDING_SECRET,
  PAYMENT_TEST_API_KEY_SECRET,
  addPaymentQuestion,
  createDraftForm,
  deletePaymentPage,
  errorSummary,
  fillAndSavePayment,
  getFormId,
  getPaymentTestApiKey,
  openPaymentQuestion,
  paymentFields,
  secretExists,
  seedPendingLiveKey,
  startPaymentQuestion
} from '~/tests/utils/payment.js'

/**
 * Covers how the designer stores, shows, clears and replaces the GOV.UK Pay
 * API keys of a payment question, and that deleting the payment page deletes
 * the keys.
 *
 * Key checks call GOV.UK Pay, so PAYMENT_TEST_API_KEY must be a working test
 * key. No real live key is available, so a pending live key is stored straight
 * in forms-manager (MANAGER_BASE_URL, default http://localhost:3001).
 */

// The slowest test takes about 5s locally and 10s on CI. 30s leaves room for a
// slow harness without a stuck test holding the run for long
test.describe.configure({ timeout: 30_000 })

// "Clear live API key" only empties the field: saving with it blank leaves the
// stored key in place (designer savePaymentSecrets skips blank keys and never
// deletes). Report: bugs/payment-clear-live-key-not-removed.md. Remove
// test.fail when fixed.
const CLEARED_LIVE_KEY_KEPT_BUG =
  'Clearing the live API key and saving does not remove the stored key'

const PENDING_BANNER =
  'Republish the form to use the updated live API key. Contact the Defra Forms team if you don’t have permission to publish forms.'

test.describe('1.23 - Payment API keys: test key', () => {
  test('1.23.1 - a saved test key is masked, read-only and shows when it was created', async ({
    page
  }) => {
    const { slug, pagesUrl } = await createDraftForm(page, 'Payment keys')
    const paymentPageUrl = await addPaymentQuestion(page, pagesUrl)
    expect(
      await secretExists(await getFormId(slug), PAYMENT_TEST_API_KEY_SECRET)
    ).toBe(true)

    await openPaymentQuestion(page, paymentPageUrl)
    const fields = paymentFields(page)
    await expect(fields.testKey).toHaveValue(MASKED_KEY)
    await expect(fields.testKey).toBeDisabled()
    await expect(page.getByText(/^Created at \d/)).toBeVisible()
    await expect(fields.clearTestKeyLink).toBeVisible()

    // No live key yet
    await expect(fields.liveKey).toHaveValue('')
    await expect(fields.liveKey).toBeEnabled()
    await expect(
      page.getByText('Live API key: No key exists', { exact: true })
    ).toBeVisible()
    await expect(fields.clearLiveKeyLink).toHaveCount(0)
  })

  test('1.23.2 - saving other changes keeps the stored test key', async ({
    page
  }) => {
    const { pagesUrl } = await createDraftForm(page, 'Payment keys')
    const paymentPageUrl = await addPaymentQuestion(page, pagesUrl)

    await openPaymentQuestion(page, paymentPageUrl)
    await fillAndSavePayment(page, { description: 'Renewal fee' })
    await page.waitForURL('**/questions')

    await openPaymentQuestion(page, paymentPageUrl)
    await expect(paymentFields(page).testKey).toHaveValue(MASKED_KEY)
    await expect(paymentFields(page).description).toHaveValue('Renewal fee')
    // The masked value is not sent back as a new key
    await expect(page.getByText(/^Created at \d/)).toBeVisible()
    await expect(page.getByText(/^Updated at \d/)).toHaveCount(0)
  })

  test('1.23.3 - "Clear test API key" empties the field and a key is required again', async ({
    page
  }) => {
    const { pagesUrl } = await createDraftForm(page, 'Payment keys')
    const paymentPageUrl = await addPaymentQuestion(page, pagesUrl)

    await openPaymentQuestion(page, paymentPageUrl)
    const fields = paymentFields(page)
    await fields.clearTestKeyLink.click()
    await expect(page).toHaveURL(/action=clear-test-key/)
    await expect(fields.testKey).toHaveValue('')
    await expect(fields.testKey).toBeEnabled()

    await fields.saveButton.click()
    await expect(errorSummary(page)).toContainText('Enter a test API key')
  })

  test('1.23.4 - a replaced test key is saved and shows when it was updated', async ({
    page
  }) => {
    const { pagesUrl } = await createDraftForm(page, 'Payment keys')
    const paymentPageUrl = await addPaymentQuestion(page, pagesUrl)

    await openPaymentQuestion(page, paymentPageUrl)
    await paymentFields(page).clearTestKeyLink.click()
    await fillAndSavePayment(page, { testKey: getPaymentTestApiKey() })
    await page.waitForURL('**/questions')

    await openPaymentQuestion(page, paymentPageUrl)
    await expect(paymentFields(page).testKey).toHaveValue(MASKED_KEY)
    await expect(page.getByText(/^Updated at \d/)).toBeVisible()
  })

  test('1.23.5 - an invalid replacement test key is rejected', async ({
    page
  }) => {
    const { pagesUrl } = await createDraftForm(page, 'Payment keys')
    const paymentPageUrl = await addPaymentQuestion(page, pagesUrl)

    await openPaymentQuestion(page, paymentPageUrl)
    await paymentFields(page).clearTestKeyLink.click()
    await fillAndSavePayment(page, {
      testKey: 'api_test_acceptance_not_a_real_key'
    })
    await expect(errorSummary(page)).toContainText(
      'Enter a valid test API key. Check the key and try again'
    )
  })
})

test.describe('1.23 - Payment API keys: pending live key', () => {
  test('1.23.6 - a pending live key is masked and the overview asks for a republish', async ({
    page
  }) => {
    const { slug, pagesUrl } = await createDraftForm(page, 'Payment keys')
    const paymentPageUrl = await addPaymentQuestion(page, pagesUrl)

    // No banner before a live key is added
    await page.goto(`/library/${slug}`)
    await expect(page.getByText(PENDING_BANNER, { exact: true })).toHaveCount(0)

    await seedPendingLiveKey(await getFormId(slug))

    await page.goto(`/library/${slug}`)
    await expect(page.getByText(PENDING_BANNER, { exact: true })).toBeVisible()

    await openPaymentQuestion(page, paymentPageUrl)
    const fields = paymentFields(page)
    await expect(fields.liveKey).toHaveValue(MASKED_KEY)
    await expect(fields.liveKey).toBeDisabled()
    await expect(page.getByText(/Pending API key:\s*Created at/)).toBeVisible()
    // The pending key is not in use until the form is published
    await expect(
      page.getByText('Live API key: No key exists', { exact: true })
    ).toBeVisible()
    await expect(fields.clearLiveKeyLink).toBeVisible()
  })

  test('1.23.7 - "Clear live API key" empties the field so a new key can be entered', async ({
    page
  }) => {
    const { slug, pagesUrl } = await createDraftForm(page, 'Payment keys')
    const paymentPageUrl = await addPaymentQuestion(page, pagesUrl)
    await seedPendingLiveKey(await getFormId(slug))

    await openPaymentQuestion(page, paymentPageUrl)
    const fields = paymentFields(page)
    await fields.clearLiveKeyLink.click()
    await expect(page).toHaveURL(/action=clear-live-key/)
    await expect(fields.liveKey).toHaveValue('')
    await expect(fields.liveKey).toBeEnabled()

    // A replacement is still checked for format
    await fillAndSavePayment(page, { liveKey: 'api_test_123' })
    await expect(errorSummary(page)).toContainText(
      "Enter the live API key in the correct format. It must start with 'api_live_'"
    )
  })

  test('1.23.10 - clearing the pending live key and saving removes it', async ({
    page
  }) => {
    test.fail(true, CLEARED_LIVE_KEY_KEPT_BUG)
    const { slug, pagesUrl } = await createDraftForm(page, 'Payment keys')
    const paymentPageUrl = await addPaymentQuestion(page, pagesUrl)
    const formId = await getFormId(slug)
    await seedPendingLiveKey(formId)

    await openPaymentQuestion(page, paymentPageUrl)
    await paymentFields(page).clearLiveKeyLink.click()
    await fillAndSavePayment(page, { liveKey: '' })
    await page.waitForURL('**/questions')

    expect(
      await secretExists(formId, PAYMENT_LIVE_API_KEY_PENDING_SECRET)
    ).toBe(false)

    await openPaymentQuestion(page, paymentPageUrl)
    const fields = paymentFields(page)
    await expect(fields.liveKey).toHaveValue('')
    await expect(fields.liveKey).toBeEnabled()
    await expect(page.getByText(/Pending API key/)).toHaveCount(0)
    await expect(
      page.getByText('Live API key: No key exists', { exact: true })
    ).toBeVisible()

    await page.goto(`/library/${slug}`)
    await expect(page.getByText(PENDING_BANNER, { exact: true })).toHaveCount(0)
  })
})

test.describe('1.23 - Payment API keys: deleting the payment question', () => {
  test('1.23.8 - deleting the payment page deletes the test key and the pending live key', async ({
    page
  }) => {
    const { slug, pagesUrl } = await createDraftForm(page, 'Payment keys')
    const paymentPageUrl = await addPaymentQuestion(page, pagesUrl)
    const formId = await getFormId(slug)
    await seedPendingLiveKey(formId)

    await deletePaymentPage(page, paymentPageUrl)

    expect(await secretExists(formId, PAYMENT_TEST_API_KEY_SECRET)).toBe(false)
    expect(
      await secretExists(formId, PAYMENT_LIVE_API_KEY_PENDING_SECRET)
    ).toBe(false)

    await page.goto(`/library/${slug}`)
    await expect(page.getByText(PENDING_BANNER, { exact: true })).toHaveCount(0)
  })

  test('1.23.9 - a new payment question after a delete starts with empty key fields', async ({
    page
  }) => {
    const { slug, pagesUrl } = await createDraftForm(page, 'Payment keys')
    const paymentPageUrl = await addPaymentQuestion(page, pagesUrl)
    await seedPendingLiveKey(await getFormId(slug))
    await deletePaymentPage(page, paymentPageUrl)

    await startPaymentQuestion(page, pagesUrl)
    const fields = paymentFields(page)
    await expect(fields.testKey).toHaveValue('')
    await expect(fields.testKey).toBeEnabled()
    await expect(fields.liveKey).toHaveValue('')
    await expect(fields.liveKey).toBeEnabled()
    await expect(
      page.getByText('Live API key: No key exists', { exact: true })
    ).toBeVisible()

    // The old key is gone, so a key must be entered again
    await fillAndSavePayment(page, {
      amount: '10',
      description: 'Licence fee'
    })
    await expect(errorSummary(page)).toContainText('Enter a test API key')
  })
})

import { test, expect, type Page } from '@playwright/test'

import { getPreviewUrl } from '~/tests/utils/preview.js'
import {
  addPaymentQuestion,
  addShortAnswerPage,
  createDraftForm,
  errorSummary,
  fillAndSavePayment,
  getPaymentTestApiKey,
  openPaymentQuestion,
  paymentFields,
  setNotificationEmail,
  startPaymentQuestion
} from '~/tests/utils/payment.js'

/**
 * Covers the payment question in the designer: the default amount, the
 * description and the API key checks, the one-payment-per-form rule, and how
 * the amount shows in the runner preview.
 *
 * The test API key checks call GOV.UK Pay, so PAYMENT_TEST_API_KEY must be a
 * working GOV.UK Pay test key and the designer must reach the internet.
 */

// Creating the form doesn't fit the 15 second global timeout on a slow harness.
// The slowest test takes about 5s locally and 10s on CI, so 30s leaves room
// without a stuck test holding the run for long
test.describe.configure({ timeout: 30_000 })

const AMOUNT_RANGE_ERROR =
  'Enter a valid payment amount between £0.00 and £100,000'

test.describe('1.22 - Payment question: amount', () => {
  test('1.22.1 - a payment question with an amount and description is saved', async ({
    page
  }) => {
    const { pagesUrl } = await createDraftForm(page, 'Payment question')
    await addPaymentQuestion(page, pagesUrl, {
      amount: '12.50',
      description: 'Licence fee'
    })

    // Page preview in the designer
    await expect(
      page.getByText('Payment required', { exact: true }).first()
    ).toBeVisible()
    await expect(
      page.getByText('£12.50', { exact: true }).first()
    ).toBeVisible()

    // The pages list summarises the payment
    await page.goto(pagesUrl)
    await expect(page.getByText('Licence fee', { exact: true })).toBeVisible()
    await expect(page.getByText('£12.50', { exact: true })).toBeVisible()
  })

  test('1.22.2 - the default amount starts at £0', async ({ page }) => {
    const { pagesUrl } = await createDraftForm(page, 'Payment question')
    await startPaymentQuestion(page, pagesUrl)
    await expect(paymentFields(page).amount).toHaveValue('0')
  })

  for (const { amount, label } of [
    { amount: '0', label: '£0.00' },
    { amount: '0.01', label: '£0.01' },
    // One decimal place is accepted and shown with two
    { amount: '15.1', label: '£15.10' },
    { amount: '100000', label: '£100,000.00' }
  ]) {
    test(`1.22.3 - amount ${amount} (boundary) is saved and shown as ${label}`, async ({
      page
    }) => {
      const { pagesUrl } = await createDraftForm(page, 'Payment question')
      await addPaymentQuestion(page, pagesUrl, { amount })

      await page.goto(pagesUrl)
      await expect(
        page.getByText('Total amount', { exact: true })
      ).toBeVisible()
      await expect(page.getByText(label, { exact: true })).toBeVisible()
    })
  }

  for (const { amount, error } of [
    { amount: '', error: 'Enter a payment amount' },
    { amount: '-1', error: AMOUNT_RANGE_ERROR },
    { amount: '-0.01', error: AMOUNT_RANGE_ERROR },
    { amount: '100000.01', error: AMOUNT_RANGE_ERROR },
    { amount: '100001', error: AMOUNT_RANGE_ERROR },
    { amount: 'ten pounds', error: AMOUNT_RANGE_ERROR },
    {
      amount: '1.234',
      error: 'Enter an amount with no more than 2 decimal places'
    }
  ]) {
    test(`1.22.4 - amount "${amount}" is rejected with "${error}"`, async ({
      page
    }) => {
      const { pagesUrl } = await createDraftForm(page, 'Payment question')
      await startPaymentQuestion(page, pagesUrl)
      await fillAndSavePayment(page, {
        amount,
        description: 'Licence fee',
        testKey: getPaymentTestApiKey()
      })

      await expect(errorSummary(page)).toContainText(error)
      await expect(page).toHaveURL(/\/details\//)
      // The value is kept so the user can correct it
      await expect(paymentFields(page).amount).toHaveValue(amount)
    })
  }

  test('1.22.5 - changing the amount of a saved payment question is saved', async ({
    page
  }) => {
    const { pagesUrl } = await createDraftForm(page, 'Payment question')
    const paymentPageUrl = await addPaymentQuestion(page, pagesUrl, {
      amount: '12.50'
    })

    await openPaymentQuestion(page, paymentPageUrl)
    await fillAndSavePayment(page, { amount: '99.99' })
    await page.waitForURL('**/questions')

    await page.goto(pagesUrl)
    await expect(page.getByText('£99.99', { exact: true })).toBeVisible()
    await expect(page.getByText('£12.50', { exact: true })).toHaveCount(0)
  })
})

test.describe('1.22 - Payment question: description', () => {
  test('1.22.6 - a blank description is rejected', async ({ page }) => {
    const { pagesUrl } = await createDraftForm(page, 'Payment question')
    await startPaymentQuestion(page, pagesUrl)
    await fillAndSavePayment(page, {
      amount: '10',
      description: '',
      testKey: getPaymentTestApiKey()
    })
    await expect(errorSummary(page)).toContainText(
      'Enter a payment description'
    )
  })

  test('1.22.7 - a description of 231 characters is rejected', async ({
    page
  }) => {
    const { pagesUrl } = await createDraftForm(page, 'Payment question')
    await startPaymentQuestion(page, pagesUrl)
    await fillAndSavePayment(page, {
      amount: '10',
      description: 'x'.repeat(231),
      testKey: getPaymentTestApiKey()
    })
    await expect(errorSummary(page)).toContainText(
      'Payment description must be 230 characters or less'
    )
  })

  test('1.22.8 - a description of 230 characters (boundary) is saved', async ({
    page
  }) => {
    const { pagesUrl } = await createDraftForm(page, 'Payment question')
    await addPaymentQuestion(page, pagesUrl, { description: 'x'.repeat(230) })
  })
})

test.describe('1.22 - Payment question: API key checks', () => {
  for (const { testKey, error } of [
    { testKey: '', error: 'Enter a test API key' },
    {
      testKey: 'not_a_key_123',
      error:
        "Enter the test API key in the correct format. It must start with 'api_test_'"
    },
    {
      // A live-looking key in the test field is the wrong format too
      testKey: 'api_live_123',
      error:
        "Enter the test API key in the correct format. It must start with 'api_test_'"
    },
    {
      // Right format, but GOV.UK Pay does not recognise it
      testKey: 'api_test_acceptance_not_a_real_key',
      error: 'Enter a valid test API key. Check the key and try again'
    }
  ]) {
    test(`1.22.9 - test API key "${testKey}" is rejected with "${error}"`, async ({
      page
    }) => {
      const { pagesUrl } = await createDraftForm(page, 'Payment question')
      await startPaymentQuestion(page, pagesUrl)
      await fillAndSavePayment(page, {
        amount: '10',
        description: 'Licence fee',
        testKey
      })
      await expect(errorSummary(page)).toContainText(error)
    })
  }

  for (const { liveKey, error } of [
    {
      liveKey: 'api_test_123',
      error:
        "Enter the live API key in the correct format. It must start with 'api_live_'"
    },
    {
      liveKey: 'api_live_acceptance_not_a_real_key',
      error: 'Enter a valid live API key. Check the key and try again'
    }
  ]) {
    test(`1.22.10 - live API key "${liveKey}" is rejected with "${error}"`, async ({
      page
    }) => {
      const { pagesUrl } = await createDraftForm(page, 'Payment question')
      await startPaymentQuestion(page, pagesUrl)
      await fillAndSavePayment(page, {
        amount: '10',
        description: 'Licence fee',
        testKey: getPaymentTestApiKey(),
        liveKey
      })
      await expect(errorSummary(page)).toContainText(error)
    })
  }

  test('1.22.11 - the live API key is optional on a draft form', async ({
    page
  }) => {
    const { pagesUrl } = await createDraftForm(page, 'Payment question')
    await addPaymentQuestion(page, pagesUrl, { liveKey: '' })
  })
})

test.describe('1.22 - Payment question: one per form', () => {
  test('1.22.12 - a second payment question cannot be added', async ({
    page
  }) => {
    const { pagesUrl } = await createDraftForm(page, 'Payment question')
    await addPaymentQuestion(page, pagesUrl)

    await startPaymentQuestion(page, pagesUrl)
    await expect(errorSummary(page)).toContainText(
      'You can only add one payment question to a form'
    )
    await expect(page).toHaveURL(/\/type\//)
  })
})

test.describe('1.22 - Payment question in the runner preview', () => {
  // Payment pages are skipped in the forward page walk. Users reach them from
  // check answers, so each form has a question page before the payment page.
  // The form needs a submission email, or the runner skips the payment check.
  async function walkToCheckAnswers(page: Page) {
    await page.goto(await getPreviewUrl(page))
    await page.getByRole('textbox', { name: 'What is your name?' }).fill('Jo')
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page).toHaveURL(/\/summary/)
  }

  test('1.22.13 - check answers asks the user to pay, then shows the description and amount', async ({
    page
  }) => {
    const { slug, pagesUrl } = await createDraftForm(page, 'Payment question')
    await addShortAnswerPage(page, pagesUrl)
    await addPaymentQuestion(page, pagesUrl, {
      amount: '1234.5',
      description: 'Abstraction licence fee'
    })
    await setNotificationEmail(page, slug)

    await walkToCheckAnswers(page)
    await page.getByRole('button', { name: 'Pay and submit' }).click()

    await expect(page).toHaveURL(/\/payment-required/)
    await expect(
      page.getByRole('heading', { name: 'Payment required' })
    ).toBeVisible()
    await expect(
      page.getByText('Abstraction licence fee', { exact: true })
    ).toBeVisible()
    await expect(page.getByText('£1,234.50', { exact: true })).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Add payment details' })
    ).toBeVisible()
  })

  test('1.22.14 - a £0 amount skips the payment page', async ({ page }) => {
    const { slug, pagesUrl } = await createDraftForm(page, 'Payment question')
    await addShortAnswerPage(page, pagesUrl)
    await addPaymentQuestion(page, pagesUrl, { amount: '0' })
    await setNotificationEmail(page, slug)

    await walkToCheckAnswers(page)
    await expect(
      page.getByRole('button', { name: 'Pay and submit' })
    ).toHaveCount(0)
    await page.getByRole('button', { name: /submit/i }).click()

    await expect(
      page.getByRole('heading', { name: 'Form submitted' })
    ).toBeVisible()
  })
})

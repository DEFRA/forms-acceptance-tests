import { expect, type Page } from '@playwright/test'

import { FormPage } from '~/pages/FormPage.js'
import { SelectPageTypePage } from '~/pages/SelectPageTypePage.js'
import { SelectQuestionTypePage } from '~/pages/SelectQuestionTypePage.js'
import { createAdminAccessToken } from '~/tests/utils/auth.js'

/** The value the designer shows in an API key field once a key is stored */
export const MASKED_KEY = '*'.repeat(40)

export const PAYMENT_TEST_API_KEY_SECRET = 'payment-test-api-key'
export const PAYMENT_LIVE_API_KEY_SECRET = 'payment-live-api-key'
export const PAYMENT_LIVE_API_KEY_PENDING_SECRET =
  'payment-live-api-key-pending'

const managerBaseUrl = process.env.MANAGER_BASE_URL ?? 'http://localhost:3001'

export function getPaymentTestApiKey() {
  const key = process.env.PAYMENT_TEST_API_KEY
  if (!key) {
    throw new Error(
      'PAYMENT_TEST_API_KEY environment variable is required for payment tests'
    )
  }
  return key
}

export type PaymentDetails = {
  amount?: string
  description?: string
  testKey?: string
  liveKey?: string
}

/**
 * Creates a new form and opens its draft editor. Returns the slug and the
 * "Add and edit pages" URL.
 */
export async function createDraftForm(page: Page, prefix: string) {
  const formPage = new FormPage(page)
  await formPage.goTo()

  await formPage.enterFormName(
    `${prefix} ${Math.random().toString().substring(2, 10)}`
  )
  await formPage.selectRadioOption('Environment Agency')
  await formPage.fillTeamDetails('Team A', 'test@test.gov.uk')
  await formPage.editDraft()
  await page.waitForURL('**/editor-v2/pages**')

  const pagesUrl = page.url()
  const slug = /\/library\/([^/?#]+)/.exec(pagesUrl)?.[1]
  if (!slug) {
    throw new Error('Could not extract form slug from URL')
  }

  return { slug, pagesUrl }
}

/**
 * From "Add and edit pages", adds a question page and chooses the Payment
 * question type, leaving the browser on the payment question details.
 */
export async function startPaymentQuestion(page: Page, pagesUrl: string) {
  await page.goto(pagesUrl)
  await new FormPage(page).addNewPageButton.click()
  await new SelectPageTypePage(page).choosePageType('question')
  const selectQuestionTypePage = new SelectQuestionTypePage(page)
  await selectQuestionTypePage.selectQuestionType('payment')
  await selectQuestionTypePage.clickSaveAndContinue()
}

export function paymentFields(page: Page) {
  return {
    amount: page.getByRole('textbox', { name: 'Default payment amount' }),
    description: page.getByRole('textbox', { name: 'Payment description' }),
    testKey: page.getByRole('textbox', { name: 'Test API key' }),
    liveKey: page.getByRole('textbox', { name: 'Live API key' }),
    clearTestKeyLink: page.getByRole('link', { name: 'Clear test API key' }),
    clearLiveKeyLink: page.getByRole('link', { name: 'Clear live API key' }),
    saveButton: page.getByRole('button', { name: 'Save and continue' })
  }
}

/** Fills only the fields given, then presses "Save and continue" */
export async function fillAndSavePayment(page: Page, details: PaymentDetails) {
  const fields = paymentFields(page)
  if (details.amount !== undefined) await fields.amount.fill(details.amount)
  if (details.description !== undefined)
    await fields.description.fill(details.description)
  if (details.testKey !== undefined) await fields.testKey.fill(details.testKey)
  if (details.liveKey !== undefined) await fields.liveKey.fill(details.liveKey)
  await fields.saveButton.click()
}

/**
 * Adds a valid payment question and waits for the page overview. Returns the
 * URL of the payment page overview ("Page 1 overview").
 */
export async function addPaymentQuestion(
  page: Page,
  pagesUrl: string,
  details: PaymentDetails = {}
) {
  await startPaymentQuestion(page, pagesUrl)
  await fillAndSavePayment(page, {
    amount: '12.50',
    description: 'Licence fee',
    testKey: getPaymentTestApiKey(),
    ...details
  })
  await page.waitForURL('**/questions')
  await expect(
    page.getByText('Changes saved successfully').first()
  ).toBeVisible()
  return page.url()
}

/** Adds a short answer question page, so the form has a page before payment */
export async function addShortAnswerPage(
  page: Page,
  pagesUrl: string,
  question = 'What is your name?'
) {
  await page.goto(pagesUrl)
  await new FormPage(page).addNewPageButton.click()
  await new SelectPageTypePage(page).choosePageType('question')
  await new FormPage(page).addNewQuestionPage(question, 'your name')
  await page.waitForURL('**/questions')
}

/**
 * Sets where submitted forms are sent. Without it the runner skips the submit
 * step, including the payment check, and shows "Form submitted" straight away.
 */
export async function setNotificationEmail(page: Page, slug: string) {
  await page.goto(`/library/${slug}/edit/notification-email`)
  await page
    .getByRole('textbox', {
      name: 'What email address should submitted forms be sent to?'
    })
    .fill('submissions@defra.gov.uk')
  await page.getByRole('button', { name: 'Save and continue' }).click()
  await page.waitForURL(`**/library/${slug}`)
}

/** From a page overview, opens the payment question details */
export async function openPaymentQuestion(page: Page, paymentPageUrl: string) {
  await page.goto(paymentPageUrl)
  await page.getByRole('link', { name: /Change\s+name/ }).click()
  await page.waitForURL('**/details/**')
}

/** Deletes the payment page from its question details */
export async function deletePaymentPage(page: Page, paymentPageUrl: string) {
  await openPaymentQuestion(page, paymentPageUrl)
  await page.getByRole('link', { name: 'Delete question' }).click()
  await page.waitForURL('**/delete/**')
  await page.getByRole('button', { name: 'Delete page' }).click()
  await page.waitForURL('**/editor-v2/pages')
}

export function errorSummary(page: Page) {
  // The designer's preview panel renders its own error summary, so only match
  // the one GOV.UK Frontend initialises for the page
  return page.locator('[data-module="govuk-error-summary"]')
}

async function managerHeaders() {
  const token = await createAdminAccessToken()
  if (!token) {
    throw new Error('Access token is required to call forms-manager')
  }
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
}

export async function getFormId(slug: string) {
  const response = await fetch(`${managerBaseUrl}/forms/slug/${slug}`, {
    headers: await managerHeaders()
  })
  expect(response.ok).toBe(true)
  const body = (await response.json()) as { id: string }
  return body.id
}

export async function secretExists(formId: string, secretName: string) {
  const response = await fetch(
    `${managerBaseUrl}/forms/${formId}/secrets/${secretName}/exists`,
    { headers: await managerHeaders() }
  )
  expect(response.ok).toBe(true)
  const body = (await response.json()) as { exists: boolean }
  return body.exists
}

/**
 * Stores a pending live API key straight in forms-manager. The designer checks
 * every live key against GOV.UK Pay and no real live key is available to the
 * tests, so this is the only way to reach the publish and "pending" states.
 */
export async function seedPendingLiveKey(formId: string) {
  const response = await fetch(
    `${managerBaseUrl}/forms/${formId}/secrets/${PAYMENT_LIVE_API_KEY_PENDING_SECRET}`,
    {
      method: 'POST',
      headers: await managerHeaders(),
      body: JSON.stringify({ secretValue: 'api_live_acceptance_test_seed' })
    }
  )
  expect(response.ok).toBe(true)
}

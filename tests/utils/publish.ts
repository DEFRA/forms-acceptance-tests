import { expect, type Page } from '@playwright/test'

import { PrivacyNoticePage } from '~/pages/PrivacyNoticePage.js'
import { TermsAndConditionsPage } from '~/pages/TermsAndConditionsPage.js'
import { getHref } from '~/tests/utils/links.js'

/**
 * Fills in everything the form overview needs before "Make draft live" can
 * succeed: submission email, support contacts, what happens next, privacy
 * notice and terms and conditions. Leaves the browser on the form overview.
 */
export async function completeFormDetailsForPublishing(
  page: Page,
  slug: string
) {
  await fillFormDetailsForPublishing(page, slug)
  await agreeToTermsAndConditions(page)
}

/**
 * Fills in the form details "Make draft live" needs, except the terms and
 * conditions. Leaves the browser on the form overview.
 */
export async function fillFormDetailsForPublishing(page: Page, slug: string) {
  await page.goto(`/library/${slug}`)

  await page
    .getByRole('link', { name: 'Enter email address for support', exact: true })
    .click()
  await page
    .getByRole('textbox', { name: 'Email address' })
    .fill('support@defra.gov.uk')
  await page
    .getByRole('textbox', { name: 'Response time' })
    .fill('We aim to respond within 2 working days')
  await page.getByRole('button', { name: 'Save and continue' }).click()

  await page.getByRole('link', { name: 'Enter what happens next' }).click()
  await page
    .getByRole('textbox', {
      name: 'What will happen after a user submits a form?'
    })
    .fill("We'll send you an email to let you know the outcome.")
  await page.getByRole('button', { name: 'Save and continue' }).click()

  await page.getByRole('link', { name: 'Add privacy notice' }).click()
  const privacyNoticePage = new PrivacyNoticePage(page)
  await privacyNoticePage.selectPrivacyNoticeType('link')
  await privacyNoticePage.fillPrivacyNoticeUrl(
    'https://www.gov.uk/help/privacy-notice'
  )
  await privacyNoticePage.clickSaveAndContinue()

  await page
    .getByRole('link', { name: 'Enter email address', exact: true })
    .click()
  await page
    .getByRole('textbox', {
      name: 'What email address should submitted forms be sent to?'
    })
    .fill('submissions@defra.gov.uk')
  await page.getByRole('button', { name: 'Save and continue' }).click()
  await page.waitForURL('**/library/**')
}

/**
 * Agrees to the terms and conditions from the form overview, and returns to
 * the overview.
 */
export async function agreeToTermsAndConditions(page: Page) {
  await page.getByRole('link', { name: 'Incomplete' }).click()
  await page.waitForURL('**/edit/terms-and-conditions')
  const termsPage = new TermsAndConditionsPage(page)
  await termsPage.agreeToTerms()
  await termsPage.clickSaveAndContinue()
  await page.waitForURL('**/library/**')
}

/**
 * Presses "Make draft live" on the overview and confirms. Does not assert the
 * outcome, so callers can check either the live status or a validation error.
 */
export async function makeDraftLive(page: Page, slug: string) {
  await page.goto(`/library/${slug}/manage-form/make-draft-live`)
  await page.getByRole('button', { name: 'Make draft live' }).click()
  await page.waitForLoadState('domcontentloaded')
}

/**
 * Fills in the form details, agrees to the terms and conditions and makes the
 * draft live. Returns the live form's URL, from the overview.
 */
export async function publishForm(page: Page, slug: string) {
  await completeFormDetailsForPublishing(page, slug)
  await makeDraftLive(page, slug)
  await expect(page).toHaveURL(new RegExp(`/library/${slug}$`))
  await expect(page.getByText('Live', { exact: true }).first()).toBeVisible()
  return getLiveFormUrl(page)
}

/** The live form link on the form overview */
export async function getLiveFormUrl(page: Page) {
  return getHref(
    page.locator('a[href*="/form/"]:not([href*="/preview/"])').first()
  )
}

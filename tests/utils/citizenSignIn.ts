import { createHash } from 'node:crypto'

import { expect, type Page } from '@playwright/test'

import { CheckYourEmailPage } from '~/pages/identity/CheckYourEmailPage.js'
import type { Language } from '~/pages/identity/IdentityText.js'
import { MobileNumberPage } from '~/pages/identity/MobileNumberPage.js'
import { SignInEmailPage } from '~/pages/identity/SignInEmailPage.js'
import { RunnerPage } from '~/pages/runner/RunnerPage.js'
import {
  OTP_PURPOSE,
  getTestOtp,
  newTestAccount,
  type TestAccount
} from '~/tests/utils/identity.js'
import { withDatabase } from '~/tests/utils/mongo.js'

/**
 * Sign-in to forms-runner. The runner sends the user to forms-identity-ui to
 * sign in, then back to the page they asked for.
 */

export const RUNNER_BASE_URL =
  process.env.RUNNER_BASE_URL ?? 'http://localhost:3009'

/**
 * The draft preview of the "components" form, which the test harness seeds
 * (see test-harness/run-harness.sh in forms-development-tools)
 */
export const SIGN_IN_FORM_PATH = '/form/preview/draft/components'

/**
 * Starts sign-in from the runner and waits for the sign-in email page. The
 * user is returned to the form at SIGN_IN_FORM_PATH afterwards.
 */
export async function startSignIn(
  page: Page,
  language: Language = 'en'
): Promise<SignInEmailPage> {
  const returnUrl = encodeURIComponent(`${SIGN_IN_FORM_PATH}/summary`)
  await page.goto(`${RUNNER_BASE_URL}/auth/sign-in?returnUrl=${returnUrl}`)

  const englishPage = new SignInEmailPage(page)
  await englishPage.expectToBeShown()
  if (language === 'en') {
    return englishPage
  }

  await englishPage.switchLanguageLink.click()
  const emailPage = new SignInEmailPage(page, language)
  await emailPage.expectToBeShown()
  return emailPage
}

/**
 * Enters the email address on the sign-in email page and then its security
 * code. Afterwards the runner is shown if the address belongs to a sign-in,
 * or the mobile number page if it does not.
 */
export async function enterEmailAndCode(
  emailPage: SignInEmailPage,
  email: string
) {
  await emailPage.enterEmail(email)

  const codePage = new CheckYourEmailPage(emailPage.page, emailPage.language)
  await codePage.expectToBeShown()
  await codePage.enterCode(
    await getTestOtp(email, OTP_PURPOSE.signInVerifyEmail)
  )
}

/** Signs in to the runner as an existing sign-in */
export async function signIn(page: Page, email: string) {
  await enterEmailAndCode(await startSignIn(page), email)

  const runnerPage = new RunnerPage(page)
  await runnerPage.expectOnForm(SIGN_IN_FORM_PATH)
  await runnerPage.expectSignedInAs(email)
}

/**
 * Creates a sign-in, by default with a new test address and test mobile
 * number. The page is left signed in to the runner.
 */
export async function createSignIn(
  page: Page,
  account: TestAccount = newTestAccount('recovery')
): Promise<TestAccount> {
  await enterEmailAndCode(await startSignIn(page), account.email)

  const mobileNumberPage = new MobileNumberPage(page)
  await mobileNumberPage.expectToBeShown()
  await mobileNumberPage.enterPhoneNumber(account.phoneNumber)

  const runnerPage = new RunnerPage(page)
  await runnerPage.expectOnForm(SIGN_IN_FORM_PATH)
  await runnerPage.expectSignedInAs(account.email)
  return account
}

/** The uid of the sign-in a forms-identity-ui sign-in page belongs to */
export function signInUid(page: Page) {
  const uid = /\/interaction\/([^/?#]+)/.exec(page.url())?.[1]
  if (!uid) {
    throw new Error(`${page.url()} is not a page of a sign-in`)
  }
  return uid
}

/**
 * The id forms-identity-api knows a sign-in by. forms-identity-ui sends it a
 * SHA-256 hash of the uid instead of the uid itself (see hash-id.js in
 * forms-identity-ui), so this is the id in its database and audit records.
 */
export function hashedSignInUid(uid: string) {
  return createHash('sha256').update(uid).digest('base64url')
}

/**
 * Ends a sign-in as if its time had run out, by deleting it from
 * forms-identity-api's database. A sign-in otherwise lasts an hour.
 */
export async function expireSignIn(uid: string) {
  const { deletedCount } = await withDatabase('forms-identity-api', (db) =>
    db
      .collection<{ _id: string }>('interaction')
      .deleteOne({ _id: hashedSignInUid(uid) })
  )
  expect(deletedCount, `the sign-in ${uid} to expire`).toBe(1)
}

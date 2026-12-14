import type { Page } from '@playwright/test'

import { CantAccessEmailPage } from '~/pages/identity/CantAccessEmailPage.js'
import { CheckNewEmailPage } from '~/pages/identity/CheckNewEmailPage.js'
import { CheckYourPhonePage } from '~/pages/identity/CheckYourPhonePage.js'
import { CodeExpiredPage } from '~/pages/identity/CodeExpiredPage.js'
import { EmailChangedPage } from '~/pages/identity/EmailChangedPage.js'
import type { Language } from '~/pages/identity/IdentityText.js'
import { NewEmailPage } from '~/pages/identity/NewEmailPage.js'
import { RunnerPage } from '~/pages/runner/RunnerPage.js'
import { startSignIn } from '~/tests/utils/citizenSignIn.js'
import {
  OTP_PURPOSE,
  getTestOtp,
  wrongCode,
  type TestAccount
} from '~/tests/utils/identity.js'

/**
 * Wrong guesses that use up a security code. This is identity-api's
 * OTP_MAX_ATTEMPTS, which the test harness leaves at its default.
 */
const OTP_MAX_ATTEMPTS = 5

/**
 * The account recovery ("I can't access my email") journey in
 * forms-identity-ui. Each step expects the page the step before it left the
 * browser on, and returns the page it leaves the browser on once that page
 * is shown.
 */
export class RecoveryJourney {
  readonly page: Page
  readonly language: Language

  constructor(page: Page, language: Language = 'en') {
    this.page = page
    this.language = language
  }

  /** Starts sign-in from the runner and follows "I can't access my email" */
  async start(): Promise<CantAccessEmailPage> {
    const emailPage = await startSignIn(this.page, this.language)
    await emailPage.cantAccessEmailLink.click()

    const cantAccessPage = new CantAccessEmailPage(this.page, this.language)
    await cantAccessPage.expectToBeShown()
    return cantAccessPage
  }

  /**
   * Enters the sign-in's email address and mobile number.
   * @param entered - the values to type, where they differ in case or
   * format from those the sign-in was created with
   */
  async enterDetails(
    account: TestAccount,
    entered: Partial<TestAccount> = {}
  ): Promise<CheckYourPhonePage> {
    await new CantAccessEmailPage(this.page, this.language).enterDetails(
      entered.email ?? account.email,
      entered.phoneNumber ?? account.phoneNumber
    )

    const checkPhonePage = new CheckYourPhonePage(this.page, this.language)
    await checkPhonePage.expectToBeShown()
    return checkPhonePage
  }

  async enterPhoneCode(account: TestAccount): Promise<NewEmailPage> {
    await new CheckYourPhonePage(this.page, this.language).enterCode(
      await getTestOtp(account.email, OTP_PURPOSE.recoveryVerifyPhone)
    )

    const newEmailPage = new NewEmailPage(this.page, this.language)
    await newEmailPage.expectToBeShown()
    return newEmailPage
  }

  async enterNewEmail(newEmail: string): Promise<CheckNewEmailPage> {
    await new NewEmailPage(this.page, this.language).enterEmail(newEmail)

    const checkNewEmailPage = new CheckNewEmailPage(this.page, this.language)
    await checkNewEmailPage.expectToBeShown()
    return checkNewEmailPage
  }

  async enterEmailCode(newEmail: string): Promise<EmailChangedPage> {
    await new CheckNewEmailPage(this.page, this.language).enterCode(
      await getTestOtp(newEmail, OTP_PURPOSE.recoveryVerifyEmail)
    )

    const emailChangedPage = new EmailChangedPage(this.page, this.language)
    await emailChangedPage.expectToBeShown()
    return emailChangedPage
  }

  /** Enters wrong codes on "Check your email" until the code is used up */
  async useUpEmailCode(newEmail: string): Promise<CodeExpiredPage> {
    const checkNewEmailPage = new CheckNewEmailPage(this.page, this.language)
    const code = await getTestOtp(newEmail, OTP_PURPOSE.recoveryVerifyEmail)

    // Each wrong code has to be submitted after the page for the previous one
    // has loaded, so the attempts cannot run in parallel
    for (let attempt = 1; attempt < OTP_MAX_ATTEMPTS; attempt++) {
      await checkNewEmailPage.enterWrongCode(wrongCode(code)) // NOSONAR
    }

    // The last attempt uses up the code and leads to the expired code page
    await checkNewEmailPage.enterCode(wrongCode(code))

    const expiredPage = new CodeExpiredPage(
      this.page,
      'recover/check-new-email/expired',
      this.language
    )
    await expiredPage.expectToBeShown()
    return expiredPage
  }

  /** Runs the journey from the start to the "email address changed" page */
  async changeEmail(
    account: TestAccount,
    newEmail: string
  ): Promise<EmailChangedPage> {
    await this.start()
    await this.enterDetails(account)
    await this.enterPhoneCode(account)
    await this.enterNewEmail(newEmail)
    return this.enterEmailCode(newEmail)
  }

  /** Presses the button on the "email address changed" page */
  async returnToForm(): Promise<RunnerPage> {
    await new EmailChangedPage(
      this.page,
      this.language
    ).returnToFormButton.click()
    return new RunnerPage(this.page)
  }
}

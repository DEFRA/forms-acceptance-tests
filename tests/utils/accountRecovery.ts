import { expect, type Page } from '@playwright/test'

import { CantAccessEmailPage } from '~/pages/identity/CantAccessEmailPage.js'
import { CheckNewEmailPage } from '~/pages/identity/CheckNewEmailPage.js'
import { CheckYourPhonePage } from '~/pages/identity/CheckYourPhonePage.js'
import { CodeExpiredPage } from '~/pages/identity/CodeExpiredPage.js'
import { EmailChangedPage } from '~/pages/identity/EmailChangedPage.js'
import { GetSecurityCodePage } from '~/pages/identity/GetSecurityCodePage.js'
import type { Language } from '~/pages/identity/IdentityText.js'
import { NewEmailPage } from '~/pages/identity/NewEmailPage.js'
import { NoMatchPage } from '~/pages/identity/NoMatchPage.js'
import type { SecurityCodePage } from '~/pages/identity/SecurityCodePage.js'
import { RunnerPage } from '~/pages/runner/RunnerPage.js'
import { signInUid, startSignIn } from '~/tests/utils/citizenSignIn.js'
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

  /**
   * Enters an email address and mobile number that do not belong to the
   * same sign-in
   */
  async enterDetailsWithoutMatch(
    email: string,
    phoneNumber: string
  ): Promise<NoMatchPage> {
    await new CantAccessEmailPage(this.page, this.language).enterDetails(
      email,
      phoneNumber
    )

    const noMatchPage = new NoMatchPage(this.page, this.language)
    await noMatchPage.expectToBeShown()
    return noMatchPage
  }

  /**
   * Opens a page of this sign-in by its address, as a user could from their
   * browser history
   * @param path - the page's path after /interaction/{uid}/
   */
  async open(path: string) {
    const { origin } = new URL(this.page.url())
    await this.page.goto(
      `${origin}/interaction/${signInUid(this.page)}/${path}`
    )
  }

  /**
   * Asks for a new code by text message from "Check your phone", and leaves
   * the browser on the page that follows: "Check your phone" again, or the
   * locked out page
   */
  async requestNewPhoneCode() {
    await new CheckYourPhonePage(this.page, this.language).openGetSecurityCode()

    const getSecurityCodePage = new GetSecurityCodePage(
      this.page,
      this.language
    )
    await getSecurityCodePage.expectToBeShown()
    await getSecurityCodePage.getSecurityCodeButton.click()
  }

  /** Asks for a new code by text message, and checks it has been sent */
  async resendPhoneCode(): Promise<CheckYourPhonePage> {
    await this.requestNewPhoneCode()
    return this.expectCodeSent(new CheckYourPhonePage(this.page, this.language))
  }

  /**
   * Asks for a new code by email from "Check your email", and leaves the
   * browser on the page that follows: "Check your email" again, or the
   * locked out page
   */
  async requestNewEmailCode() {
    const checkNewEmailPage = new CheckNewEmailPage(this.page, this.language)
    await checkNewEmailPage.problemsWithCode.click()
    await checkNewEmailPage.sendCodeAgainButton.click()
  }

  /** Asks for a new code by email, and checks it has been sent */
  async resendEmailCode(): Promise<CheckNewEmailPage> {
    await this.requestNewEmailCode()
    return this.expectCodeSent(new CheckNewEmailPage(this.page, this.language))
  }

  private async expectCodeSent<T extends SecurityCodePage>(
    codePage: T
  ): Promise<T> {
    await codePage.expectToBeShown()
    await expect(codePage.codeSentBanner).toBeVisible()
    return codePage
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

  /** Enters wrong codes on "Check your phone" until the code is used up */
  async useUpPhoneCode(account: TestAccount): Promise<CodeExpiredPage> {
    return this.useUpCode(
      new CheckYourPhonePage(this.page, this.language),
      await getTestOtp(account.email, OTP_PURPOSE.recoveryVerifyPhone),
      'recover/check-phone/expired'
    )
  }

  /** Enters wrong codes on "Check your email" until the code is used up */
  async useUpEmailCode(newEmail: string): Promise<CodeExpiredPage> {
    return this.useUpCode(
      new CheckNewEmailPage(this.page, this.language),
      await getTestOtp(newEmail, OTP_PURPOSE.recoveryVerifyEmail),
      'recover/check-new-email/expired'
    )
  }

  private async useUpCode(
    codePage: SecurityCodePage,
    code: string,
    expiredPath: string
  ): Promise<CodeExpiredPage> {
    // Each wrong code has to be submitted after the page for the previous one
    // has loaded, so the attempts cannot run in parallel
    for (let attempt = 1; attempt < OTP_MAX_ATTEMPTS; attempt++) {
      await codePage.enterWrongCode(wrongCode(code)) // NOSONAR
    }

    // The last attempt uses up the code and leads to the expired code page
    await codePage.enterCode(wrongCode(code))

    const expiredPage = new CodeExpiredPage(
      this.page,
      expiredPath,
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

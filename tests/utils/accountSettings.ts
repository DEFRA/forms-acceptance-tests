import type { Page } from '@playwright/test'

import { AccountCodePage } from '~/pages/identity/account/AccountCodePage.js'
import { AccountGetCodePage } from '~/pages/identity/account/AccountGetCodePage.js'
import { AccountNewDetailPage } from '~/pages/identity/account/AccountNewDetailPage.js'
import { AccountPage } from '~/pages/identity/account/AccountPage.js'
import { SignInDeletedPage } from '~/pages/identity/account/SignInDeletedPage.js'
import { IDENTITY_TEXT } from '~/pages/identity/IdentityText.js'
import { RunnerPage } from '~/pages/runner/RunnerPage.js'
import {
  OTP_PURPOSE,
  getTestOtp,
  type TestAccount
} from '~/tests/utils/identity.js'

const text = IDENTITY_TEXT.en.account

/**
 * The journeys of the "Security settings" page of forms-identity-ui, in
 * English. Each journey expects the page the step before it left the browser
 * on, and returns the page it leaves the browser on once that page is shown.
 */
export class AccountJourney {
  readonly page: Page

  constructor(page: Page) {
    this.page = page
  }

  /**
   * Opens the account page from a runner page the user is signed in on: the
   * email address in the header leads to the form's homepage, which links to
   * the account page
   */
  async open(email: string): Promise<AccountPage> {
    await new RunnerPage(this.page).header
      .getByRole('link', { name: email })
      .click()
    await this.page.getByRole('link', { name: 'Security', exact: true }).click()

    const accountPage = new AccountPage(this.page)
    await accountPage.expectToBeShown()
    return accountPage
  }

  /** Changes the email address, from the account page back to it */
  async changeEmail(
    account: TestAccount,
    newEmail: string
  ): Promise<AccountPage> {
    await new AccountPage(this.page).changeEmailLink.click()
    await this.getCode('/account/change-email', text.getCodeButton)

    await this.enterCode(
      new AccountCodePage(
        this.page,
        '/account/change-email/phone-sent-code',
        text.checkPhoneHeading
      ),
      await getTestOtp(account.email, OTP_PURPOSE.changeEmailVerifyPhone)
    )

    await this.enterNewDetail(
      new AccountNewDetailPage(
        this.page,
        '/account/change-email/enter-email',
        text.newEmailHeading,
        IDENTITY_TEXT.en.continueButton
      ),
      newEmail
    )

    await this.enterCode(
      new AccountCodePage(
        this.page,
        '/account/change-email/email-code',
        text.checkEmailHeading,
        text.confirmAndChangeButton
      ),
      await getTestOtp(newEmail, OTP_PURPOSE.changeEmailVerifyEmail)
    )

    return this.expectBackOnAccountPage(text.emailChangedBanner)
  }

  /** Changes the mobile number, from the account page back to it */
  async changePhone(
    account: TestAccount,
    newPhoneNumber: string
  ): Promise<AccountPage> {
    await new AccountPage(this.page).changePhoneLink.click()
    await this.getCode('/account/change-phone', text.getCodeButton)

    await this.enterCode(
      new AccountCodePage(
        this.page,
        '/account/change-phone/email-code',
        text.checkEmailHeading
      ),
      await getTestOtp(account.email, OTP_PURPOSE.changePhoneVerifyEmail)
    )

    await this.enterNewDetail(
      new AccountNewDetailPage(
        this.page,
        '/account/change-phone/enter-phone',
        text.newPhoneHeading,
        text.changeButton
      ),
      newPhoneNumber
    )

    return this.expectBackOnAccountPage(text.phoneChangedBanner)
  }

  /** Deletes the sign-in, from the account page */
  async deleteSignIn(account: TestAccount): Promise<SignInDeletedPage> {
    await new AccountPage(this.page).deleteLink.click()
    await this.getCode(
      '/account/delete-account',
      IDENTITY_TEXT.en.continueButton
    )

    await this.enterCode(
      new AccountCodePage(
        this.page,
        '/account/delete-account/email-code',
        text.checkEmailHeading,
        text.deleteSignInButton
      ),
      await getTestOtp(account.email, OTP_PURPOSE.deleteAccountVerifyEmail)
    )

    const deletedPage = new SignInDeletedPage(this.page)
    await deletedPage.expectToBeShown()
    return deletedPage
  }

  private async getCode(path: string, buttonText: string) {
    const getCodePage = new AccountGetCodePage(this.page, path, buttonText)
    await getCodePage.expectToBeShown()
    await getCodePage.getCodeButton.click()
  }

  private async enterCode(codePage: AccountCodePage, code: string) {
    await codePage.expectToBeShown()
    await codePage.enterCode(code)
  }

  private async enterNewDetail(
    newDetailPage: AccountNewDetailPage,
    value: string
  ) {
    await newDetailPage.expectToBeShown()
    await newDetailPage.enter(value)
  }

  private async expectBackOnAccountPage(banner: string): Promise<AccountPage> {
    const accountPage = new AccountPage(this.page)
    await accountPage.expectToBeShown()
    await accountPage.expectSuccessBanner(banner)
    return accountPage
  }
}

import { expect, test } from '~/fixtures/accountRecovery.js'
import { CantAccessEmailPage } from '~/pages/identity/CantAccessEmailPage.js'
import { CheckNewEmailPage } from '~/pages/identity/CheckNewEmailPage.js'
import { GetSecurityCodePage } from '~/pages/identity/GetSecurityCodePage.js'
import { MobileNumberPage } from '~/pages/identity/MobileNumberPage.js'
import { RunnerPage } from '~/pages/runner/RunnerPage.js'
import { RecoveryJourney } from '~/tests/utils/accountRecovery.js'
import {
  SIGN_IN_FORM_PATH,
  enterEmailAndCode,
  signIn,
  startSignIn
} from '~/tests/utils/citizenSignIn.js'
import { OTP_PURPOSE, getTestOtp } from '~/tests/utils/identity.js'

// These tests sign in to forms-runner with test sign-ins, not as the
// worker's designer user
test.use({ storageState: { cookies: [], origins: [] } })

// Each test creates a sign-in and then goes through most of the recovery
// journey, which takes longer than the default 15 seconds
test.describe.configure({ timeout: 30000 })

test.describe('Account recovery', () => {
  test('the sign-in email page links to account recovery', async ({ page }) => {
    const emailPage = await startSignIn(page)

    await expect(emailPage.cantAccessEmailLink).toBeVisible()
    await emailPage.cantAccessEmailLink.click()

    await new CantAccessEmailPage(page).expectToBeShown()
  })

  test('the email address and mobile number of a sign-in get a code by text message', async ({
    account,
    recovery
  }) => {
    await recovery.start()
    const checkPhonePage = await recovery.enterDetails(account)

    await checkPhonePage.expectPhoneEnding(account.phoneNumber)
    expect(
      await getTestOtp(account.email, OTP_PURPOSE.recoveryVerifyPhone)
    ).toMatch(/^\d{6}$/)
  })

  test('the text message code leads to the new email address page', async ({
    account,
    recovery
  }) => {
    await recovery.start()
    await recovery.enterDetails(account)

    // enterPhoneCode checks that the new email address page is shown
    const newEmailPage = await recovery.enterPhoneCode(account)
    await expect(newEmailPage.emailInput).toBeEditable()
  })

  test('the new email address gets a code by email', async ({
    account,
    newEmail,
    recovery
  }) => {
    await recovery.start()
    await recovery.enterDetails(account)
    await recovery.enterPhoneCode(account)
    const checkNewEmailPage = await recovery.enterNewEmail(newEmail)

    await checkNewEmailPage.expectSentTo(newEmail)
    expect(await getTestOtp(newEmail, OTP_PURPOSE.recoveryVerifyEmail)).toMatch(
      /^\d{6}$/
    )
  })

  test('the email code changes the email address', async ({
    account,
    newEmail,
    recovery
  }) => {
    const emailChangedPage = await recovery.changeEmail(account, newEmail)

    await emailChangedPage.expectNewEmail(newEmail)
  })

  test('continuing after the change signs the user in to the form they started from', async ({
    account,
    newEmail,
    recovery
  }) => {
    await recovery.changeEmail(account, newEmail)
    const runnerPage = await recovery.returnToForm()

    await runnerPage.expectOnForm(SIGN_IN_FORM_PATH)
    await runnerPage.expectSignedInAs(newEmail)
  })

  test('after the change the new address signs in and the old one does not', async ({
    account,
    newEmail,
    recovery,
    browser
  }) => {
    await recovery.changeEmail(account, newEmail)

    const newAddressContext = await browser.newContext()
    await signIn(await newAddressContext.newPage(), newEmail)
    await newAddressContext.close()

    // The old address no longer belongs to a sign-in, so after its code the
    // user is asked for a mobile number to create a new one
    const oldAddressContext = await browser.newContext()
    const oldAddressPage = await oldAddressContext.newPage()
    await enterEmailAndCode(await startSignIn(oldAddressPage), account.email)
    await new MobileNumberPage(oldAddressPage).expectToBeShown()
    await oldAddressContext.close()
  })

  test('"Get a new code" on "Check your phone" sends a new code', async ({
    account,
    recovery,
    page
  }) => {
    await recovery.start()
    const checkPhonePage = await recovery.enterDetails(account)
    const firstCode = await getTestOtp(
      account.email,
      OTP_PURPOSE.recoveryVerifyPhone
    )

    await checkPhonePage.openGetSecurityCode()
    const getSecurityCodePage = new GetSecurityCodePage(page)
    await getSecurityCodePage.expectToBeShown()
    await getSecurityCodePage.getSecurityCodeButton.click()

    await checkPhonePage.expectToBeShown()
    await expect(checkPhonePage.codeSentBanner).toBeVisible()
    // A new code is random, so there is a one in a million chance it is the
    // same as the first
    expect(
      await getTestOtp(account.email, OTP_PURPOSE.recoveryVerifyPhone)
    ).not.toBe(firstCode)
    await recovery.enterPhoneCode(account)
  })

  test('a new email code can be sent from the expired code page', async ({
    account,
    newEmail,
    recovery,
    page
  }) => {
    await recovery.start()
    await recovery.enterDetails(account)
    await recovery.enterPhoneCode(account)
    await recovery.enterNewEmail(newEmail)
    const firstCode = await getTestOtp(
      newEmail,
      OTP_PURPOSE.recoveryVerifyEmail
    )

    const expiredPage = await recovery.useUpEmailCode(newEmail)
    await expiredPage.sendNewCodeButton.click()

    const checkNewEmailPage = new CheckNewEmailPage(page)
    await checkNewEmailPage.expectToBeShown()
    await expect(checkNewEmailPage.codeSentBanner).toBeVisible()
    // A new code is random, so there is a one in a million chance it is the
    // same as the first
    expect(
      await getTestOtp(newEmail, OTP_PURPOSE.recoveryVerifyEmail)
    ).not.toBe(firstCode)
    await recovery.enterEmailCode(newEmail)
  })

  const enteredDetails = [
    {
      description: 'an upper case email address and a +44 mobile number',
      email: (email: string) => email.toUpperCase(),
      phoneNumber: (phoneNumber: string) => `+44${phoneNumber.slice(1)}`
    },
    {
      description:
        'a mixed case email address and a mobile number with a space',
      email: (email: string) =>
        email
          .replace(/^./, (first) => first.toUpperCase())
          .replace(/@.*$/, (domain) => domain.toUpperCase()),
      phoneNumber: (phoneNumber: string) =>
        `${phoneNumber.slice(0, 5)} ${phoneNumber.slice(5)}`
    }
  ]

  for (const entered of enteredDetails) {
    test(`the sign-in is found from ${entered.description}`, async ({
      account,
      recovery
    }) => {
      await recovery.start()
      const checkPhonePage = await recovery.enterDetails(account, {
        email: entered.email(account.email),
        phoneNumber: entered.phoneNumber(account.phoneNumber)
      })

      // A code is sent only when the details match a sign-in, so reaching
      // the new email address page with it shows that they matched
      await checkPhonePage.expectPhoneEnding(account.phoneNumber)
      await recovery.enterPhoneCode(account)
    })
  }

  test('recovery signs the sign-in out of its other runner sessions', async ({
    account,
    newEmail,
    recovery,
    browser
  }) => {
    // Two other browsers, such as another computer and a private window
    const otherContexts = [
      await browser.newContext(),
      await browser.newContext()
    ]
    const otherPages = await Promise.all(
      otherContexts.map((context) => context.newPage())
    )
    for (const otherPage of otherPages) {
      await signIn(otherPage, account.email)
    }

    await recovery.changeEmail(account, newEmail)

    for (const otherPage of otherPages) {
      await otherPage.reload()
      await new RunnerPage(otherPage).expectSignedOut(account.email)
    }
    await Promise.all(otherContexts.map((context) => context.close()))
  })

  test('the back button on the "email address changed" page does not show the email code page again', async ({
    account,
    newEmail,
    recovery,
    page
  }) => {
    const emailChangedPage = await recovery.changeEmail(account, newEmail)

    await page.goBack()

    // "Check your email" sends a user whose code is used back to this page
    await emailChangedPage.expectToBeShown()
    await expect(new CheckNewEmailPage(page).codeInput).toBeHidden()
  })

  test('the journey can be completed in Welsh', async ({
    account,
    newEmail,
    page
  }) => {
    const recovery = new RecoveryJourney(page, 'cy')

    // Each step checks the page it leads to by its Welsh heading
    await recovery.start()
    const checkPhonePage = await recovery.enterDetails(account)
    await checkPhonePage.expectPhoneEnding(account.phoneNumber)
    await recovery.enterPhoneCode(account)
    const checkNewEmailPage = await recovery.enterNewEmail(newEmail)
    await checkNewEmailPage.expectSentTo(newEmail)
    const emailChangedPage = await recovery.enterEmailCode(newEmail)
    await emailChangedPage.expectNewEmail(newEmail)

    const runnerPage = await recovery.returnToForm()
    await runnerPage.expectOnForm(SIGN_IN_FORM_PATH)
    await runnerPage.expectSignedInAs(newEmail)
  })

  // identity-api sends no email or text message to a test address. It keeps
  // only the code, without its language or wording, and keeps nothing of the
  // "email address changed" notices (notice-service.js). These tests can be
  // written once identity-api keeps what it would have sent to a test
  // address, or once the tests can read messages back from GOV.UK Notify
  const notCheckable = {
    annotation: {
      type: 'fixme',
      description:
        'identity-api does not keep the emails or text messages it would send to a test address'
    }
  }

  test.fixme(
    'the new address is sent an email saying the address has been changed to it',
    notCheckable,
    () => {}
  )

  test.fixme(
    'the old address is sent an email saying the address has been changed, without the new address',
    notCheckable,
    () => {}
  )

  test.fixme(
    'in Welsh, both codes and both "email address changed" emails are in Welsh',
    notCheckable,
    () => {}
  )
})

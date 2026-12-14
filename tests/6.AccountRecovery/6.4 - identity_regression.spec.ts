import { test } from '~/fixtures/accountRecovery.js'
import { MobileNumberPage } from '~/pages/identity/MobileNumberPage.js'
import { SignOutPage } from '~/pages/identity/SignOutPage.js'
import { RunnerPage } from '~/pages/runner/RunnerPage.js'
import { SignedOutPage } from '~/pages/runner/SignedOutPage.js'
import { RecoveryJourney } from '~/tests/utils/accountRecovery.js'
import { AccountJourney } from '~/tests/utils/accountSettings.js'
import {
  RUNNER_BASE_URL,
  SIGN_IN_FORM_PATH,
  enterEmailAndCode,
  signIn,
  startSignIn
} from '~/tests/utils/citizenSignIn.js'
import {
  clearCodeRequestLimits,
  newTestEmail,
  otherTestPhoneNumber
} from '~/tests/utils/identity.js'

// Sonar rule S2699 does not see checks made inside page object and journey
// methods, such as expectErrors(), so it reports the tests below that check
// only that way as having no assertions. Those tests are marked NOSONAR.
// eslint's playwright/expect-expect rule is set up to recognise these
// methods, so it still reports a test that has no checks at all.

// These tests sign in to forms-runner with test sign-ins, not as the
// worker's designer user
test.use({ storageState: { cookies: [], origins: [] } })

test.describe.configure({ timeout: 30000 })

// The parts of forms-identity that account recovery changed, besides the
// recovery journey itself
test.describe('Sign-in after the account recovery changes', () => {
  test('a sign-in created with a mobile number can sign in again', /* NOSONAR */ async ({
    account,
    page
  }) => {
    // The account fixture creates the sign-in in a browser of its own
    await enterEmailAndCode(await startSignIn(page), account.email)

    const runnerPage = new RunnerPage(page)
    await runnerPage.expectOnForm(SIGN_IN_FORM_PATH)
    await runnerPage.expectSignedInAs(account.email)
  })

  test('the email address can be changed on the account page', /* NOSONAR */ async ({
    account,
    page,
    browser
  }) => {
    const newEmail = newTestEmail('changed')
    await signIn(page, account.email)

    const accountJourney = new AccountJourney(page)
    await accountJourney.open(account.email)
    await accountJourney.changeEmail(account, newEmail)

    const otherContext = await browser.newContext()
    const otherPage = await otherContext.newPage()
    await enterEmailAndCode(await startSignIn(otherPage), newEmail)
    await new RunnerPage(otherPage).expectSignedInAs(newEmail)
    await otherContext.close()
  })

  test('the mobile number can be changed on the account page', /* NOSONAR */ async ({
    account,
    page,
    browser
  }) => {
    const newPhoneNumber = otherTestPhoneNumber(account.phoneNumber)
    // An earlier test may have asked for codes for this number
    await clearCodeRequestLimits({ ...account, phoneNumber: newPhoneNumber })
    await signIn(page, account.email)

    const accountJourney = new AccountJourney(page)
    await accountJourney.open(account.email)
    await accountJourney.changePhone(account, newPhoneNumber)

    // Recovery sends a code only when the email address and mobile number
    // belong to the same sign-in
    const otherContext = await browser.newContext()
    const recovery = new RecoveryJourney(await otherContext.newPage())
    await recovery.start()
    const checkPhonePage = await recovery.enterDetails(account, {
      phoneNumber: newPhoneNumber
    })
    await checkPhonePage.expectPhoneEnding(newPhoneNumber)
    await otherContext.close()
  })

  test('the sign-in can be deleted on the account page', /* NOSONAR */ async ({
    account,
    page,
    browser
  }) => {
    await signIn(page, account.email)

    const accountJourney = new AccountJourney(page)
    await accountJourney.open(account.email)
    await accountJourney.deleteSignIn(account)

    // The address no longer belongs to a sign-in, so after its code the user
    // is asked for a mobile number to create a new one
    const otherContext = await browser.newContext()
    const otherPage = await otherContext.newPage()
    await enterEmailAndCode(await startSignIn(otherPage), account.email)
    await new MobileNumberPage(otherPage).expectToBeShown()
    await otherContext.close()
  })

  test('deleting the sign-in signs the user out of forms-runner', /* NOSONAR */ async ({
    account,
    page
  }) => {
    await signIn(page, account.email)

    const accountJourney = new AccountJourney(page)
    await accountJourney.open(account.email)
    await accountJourney.deleteSignIn(account)

    await page.goto(`${RUNNER_BASE_URL}${SIGN_IN_FORM_PATH}`)
    await new RunnerPage(page).expectSignedOut(account.email)
  })

  test('signing out of forms-runner ends the sign-in', /* NOSONAR */ async ({
    account,
    page
  }) => {
    await signIn(page, account.email)

    const runnerPage = new RunnerPage(page)
    await runnerPage.signOutLink.click()
    const signOutPage = new SignOutPage(page)
    await signOutPage.expectToBeShown()
    await signOutPage.signOutButton.click()

    await new SignedOutPage(page).expectToBeShown()
    await page.goto(`${RUNNER_BASE_URL}${SIGN_IN_FORM_PATH}`)
    await runnerPage.expectSignedOut(account.email)
  })
})

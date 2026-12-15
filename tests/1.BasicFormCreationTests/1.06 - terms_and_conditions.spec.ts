import { test, expect } from '~/tests/fixtures.js'
import { TermsAndConditionsPage } from '~/pages/TermsAndConditionsPage.js'
import {
  agreeToTermsAndConditions,
  fillFormDetailsForPublishing,
  makeDraftLive
} from '~/tests/utils/publish.js'

test('1.6.1 - should navigate to terms and conditions page and agree', async ({
  page,
  newForm
}) => {
  // Verify T&C shows as 'Incomplete' on the overview page
  await expect(page).toHaveURL(newForm.overviewUrl)
  const incompleteLink = page.getByRole('link', { name: 'Incomplete' })
  await expect(incompleteLink).toBeVisible()

  // Click the 'Incomplete' link to navigate to T&C page
  await incompleteLink.click()
  await page.waitForURL('**/edit/terms-and-conditions')

  // Verify T&C page is displayed
  const termsAndConditionsPage = new TermsAndConditionsPage(page)
  await termsAndConditionsPage.expectOnPage()

  // Agree to terms and conditions
  await termsAndConditionsPage.agreeToTerms()
  await termsAndConditionsPage.clickSaveAndContinue()

  // Verify redirected back to overview with success notification
  await expect(page).toHaveURL(newForm.overviewUrl)
  await expect(
    page
      .getByLabel('Success')
      .getByText('Terms and conditions accepted', { exact: true })
  ).toBeVisible()

  // Verify T&C now shows as 'Agreed'
  await expect(page.getByText('Agreed', { exact: true })).toBeVisible()
})

test('1.6.2 - should show validation error when checkbox is not checked', async ({
  page,
  newForm
}) => {
  // Navigate to T&C page
  await expect(page).toHaveURL(newForm.overviewUrl)
  await page.getByRole('link', { name: 'Incomplete' }).click()
  await page.waitForURL('**/edit/terms-and-conditions')

  // Submit without checking the checkbox
  const termsAndConditionsPage = new TermsAndConditionsPage(page)
  await termsAndConditionsPage.clickSaveAndContinue()

  // Verify validation error is displayed in the error summary
  await expect(
    page.getByRole('link', {
      name: 'You must confirm you meet the terms and conditions to continue'
    })
  ).toBeVisible()
})

test('1.6.3 - should cancel and return to form overview', async ({
  page,
  newForm
}) => {
  // Navigate to T&C page
  await expect(page).toHaveURL(newForm.overviewUrl)
  await page.getByRole('link', { name: 'Incomplete' }).click()
  await page.waitForURL('**/edit/terms-and-conditions')

  // Click cancel
  const termsAndConditionsPage = new TermsAndConditionsPage(page)
  await termsAndConditionsPage.clickCancel()

  // Verify redirected back to overview, with T&C still 'Incomplete'
  await expect(page).toHaveURL(newForm.overviewUrl)
  await expect(page.getByRole('link', { name: 'Incomplete' })).toBeVisible()
})

test('1.6.4 - should require terms and conditions before publishing a new form', async ({
  page,
  formPage,
  selectPageTypePage,
  draftForm
}) => {
  test.slow()

  // A form that has everything it needs to go live except the T&C
  await formPage.addNewPageButton.click()
  await selectPageTypePage.choosePageType('question')
  await formPage.addNewQuestionPage('What is your name?', 'Your name')
  await fillFormDetailsForPublishing(page, draftForm.slug)

  // Publishing is refused until the T&C are agreed
  await makeDraftLive(page, draftForm.slug)
  await expect(
    page.getByText(
      'You must confirm you meet the terms and conditions before you make this form live.',
      { exact: true }
    )
  ).toBeVisible()

  // Agree, then publishing works
  await page.goto(draftForm.overviewUrl)
  await agreeToTermsAndConditions(page)
  await expect(page.getByText('Agreed', { exact: true })).toBeVisible()

  await makeDraftLive(page, draftForm.slug)
  await expect(page).toHaveURL(draftForm.overviewUrl)
  await expect(page.getByText('Live', { exact: true }).first()).toBeVisible()
})

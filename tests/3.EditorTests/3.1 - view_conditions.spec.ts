import { expect, test } from '~/tests/fixtures.js'
import { EditConditionPage } from '~/pages/EditConditionPage.js'

// Every test starts on a draft form with one question page
test.beforeEach(async ({ page, draftForm, formPage, selectPageTypePage }) => {
  await expect(page).toHaveURL(draftForm.pagesUrl)
  await formPage.addNewPageButton.click()
  await selectPageTypePage.choosePageType('question')
  await formPage.addNewQuestionPage('What is your name?', 'Your name')
})

test('3.1.1 - Conditions Manager should display no conditions', async ({
  formPage,
  pageOverview
}) => {
  const successBanner = await formPage.successBannerIsDisplayed()
  await expect(successBanner).toBeVisible()
  await expect(pageOverview.manageConditionsButton).toBeVisible()
  await pageOverview.clickConditionsTab()
  await pageOverview.verifyNoConditionsState()
})

test('3.1.2 - should create a condition', async ({ page, pageOverview }) => {
  await expect(pageOverview.manageConditionsButton).toBeVisible()
  await pageOverview.manageConditionsButton.click()
  await pageOverview.goToCreateNewCondition()
  const editConditionPage = new EditConditionPage(page)
  await editConditionPage.selectQuestion('Page 1: What is your name?')
  // Wait for the page to be fully loaded
  await page.waitForLoadState('networkidle')

  await editConditionPage.selectOperator('Is')
  // Wait for the page to be fully loaded
  await page.waitForLoadState('networkidle')

  const valueInput = page.locator('input[name="items[0][value]"]')
  if (await valueInput.isVisible()) {
    await valueInput.fill('Bob')
  }
  await editConditionPage.setConditionName('Name is Bob')
  await editConditionPage.saveCondition()

  await expect(page).toHaveURL(/editor-v2\/conditions/)
})

test('should display all key elements on EditQuestionPage', async ({
  pageOverview,
  page
}) => {
  const editQuestionPage = new EditConditionPage(page)
  await expect(pageOverview.manageConditionsButton).toBeVisible()
  await pageOverview.manageConditionsButton.click()
  await pageOverview.goToCreateNewCondition()

  await expect(editQuestionPage.pageHeading).toBeVisible()
  await expect(editQuestionPage.selectQuestionButton).toBeVisible()

  // await expect(editQuestionPage.questionInput).toBeVisible();
  // await expect(editQuestionPage.hintTextInput).toBeVisible();
  // await expect(editQuestionPage.optionalCheckbox).toBeVisible();
  // await expect(editQuestionPage.shortDescriptionInput).toBeVisible();
  // await expect(editQuestionPage.minLengthInput).toBeVisible();
  // await expect(editQuestionPage.maxLengthInput).toBeVisible();
  // await expect(editQuestionPage.regexInput).toBeVisible();
  // await expect(editQuestionPage.classesInput).toBeVisible();
  // await expect(editQuestionPage.saveAndContinueButton).toBeVisible();
  // await expect(editQuestionPage.deleteQuestionLink).toBeVisible();
  // await expect(editQuestionPage.previewPageButton).toBeVisible();
  // await expect(editQuestionPage.previewErrorMessagesButton).toBeVisible();
  // await expect(editQuestionPage.addItemButton).toBeVisible();
  // await expect(editQuestionPage.itemTextBox).toBeVisible();
  // await expect(editQuestionPage.saveItemButton).toBeVisible();
  // await expect(editQuestionPage.radioHint).toBeVisible();
  // await expect(editQuestionPage.advancedFeaturesLink).toBeVisible();
  // await expect(editQuestionPage.uniqueIdentifierInput).toBeVisible();
  await expect(editQuestionPage.cancelLink).toBeVisible()
  // await expect(editQuestionPage.reorderLink).toBeVisible();
  // await expect(editQuestionPage.doneLink).toBeVisible();
  // await expect(editQuestionPage.pagePreviewLabel).toBeVisible();
  // await expect(editQuestionPage.questionText).toBeVisible();

  // await expect(editQuestionPage.operatorDropdown).toBeVisible();
})

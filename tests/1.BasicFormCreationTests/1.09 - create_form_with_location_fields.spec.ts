import { test, expect } from '~/tests/fixtures.js'

// Every test starts on a new draft form
test.beforeEach(async ({ page, draftForm }) => {
  await expect(page).toHaveURL(draftForm.pagesUrl)
})

test('1.2.9.1 - should create a new form with Easting and Northing field', async ({
  formPage,
  selectPageTypePage,
  selectQuestionTypePage,
  pageOverview,
  editQuestionPage
}) => {
  await formPage.addNewPageButton.click()

  await selectPageTypePage.choosePageType('question')

  await selectQuestionTypePage.selectQuestionType('location')
  await selectQuestionTypePage.selectSubtype('eastingNorthing')
  await selectQuestionTypePage.clickSaveAndContinue()

  await formPage.createWrittenAnswer(
    'What is the location?',
    'easting-northing'
  )

  await pageOverview.verifySuccessBanner('Changes saved successfully')
  await pageOverview.verifyPageHeading('Page 1 overview')

  await pageOverview.clickChangeLinkForQuestionByName('What is the location?')

  await editQuestionPage.fillQuestionDetails(
    'Enter the site location',
    'For example. Easting: 248741, Northing: 63688',
    'Site location'
  )

  await editQuestionPage.setOptionalCheckbox(true)
  await editQuestionPage.setGiveInstructionsCheckbox(true)

  await editQuestionPage.clickSaveAndContinue()

  await pageOverview.verifySuccessBanner('Changes saved successfully')

  await pageOverview.clickChangeLinkForQuestionByName('Enter the site location')
  await expect(editQuestionPage.optionalCheckbox).toBeChecked()
  await expect(editQuestionPage.giveInstructionsCheckbox).toBeChecked()
})

test('1.2.9.1a - should persist Sites of Special Scientific Interest for Easting and Northing', async ({
  formPage,
  selectPageTypePage,
  selectQuestionTypePage,
  pageOverview,
  editQuestionPage
}) => {
  await formPage.addNewPageButton.click()

  await selectPageTypePage.choosePageType('question')

  await selectQuestionTypePage.selectQuestionType('location')
  await selectQuestionTypePage.selectSubtype('eastingNorthing')
  await selectQuestionTypePage.clickSaveAndContinue()

  await formPage.createWrittenAnswer(
    'Enter the SSSI location',
    'easting-northing-sssi'
  )

  await pageOverview.verifySuccessBanner('Changes saved successfully')
  await pageOverview.verifyPageHeading('Page 1 overview')

  await pageOverview.clickChangeLinkForQuestionByName('Enter the SSSI location')
  await editQuestionPage.expandAdditionalSettings()
  await expect(editQuestionPage.sssiCheckbox).toBeVisible()
  await editQuestionPage.setSssiCheckbox(true)
  await editQuestionPage.clickSaveAndContinue()

  await pageOverview.verifySuccessBanner('Changes saved successfully')

  await pageOverview.clickChangeLinkForQuestionByName('Enter the SSSI location')
  await editQuestionPage.expandAdditionalSettings()
  await expect(editQuestionPage.sssiCheckbox).toBeChecked()
})

test('1.2.9.2 - should create a new form with Latitude and Longitude field', async ({
  formPage,
  selectPageTypePage,
  selectQuestionTypePage,
  pageOverview,
  editQuestionPage
}) => {
  await formPage.addNewPageButton.click()

  await selectPageTypePage.choosePageType('question')

  await selectQuestionTypePage.selectQuestionType('location')
  await selectQuestionTypePage.selectSubtype('latitudeLongitude')
  await selectQuestionTypePage.clickSaveAndContinue()

  await formPage.createWrittenAnswer('Enter coordinates', 'lat-long')

  await pageOverview.verifySuccessBanner('Changes saved successfully')
  await pageOverview.verifyPageHeading('Page 1 overview')

  await pageOverview.clickChangeLinkForQuestionByName('Enter coordinates')

  await editQuestionPage.fillQuestionDetails(
    'What are the site coordinates?',
    'For example. Latitude: 52.123456, Longitude: -1.234567',
    'Site coordinates'
  )

  await editQuestionPage.setOptionalCheckbox(true)
  await editQuestionPage.setGiveInstructionsCheckbox(true)

  await editQuestionPage.clickSaveAndContinue()

  await pageOverview.verifySuccessBanner('Changes saved successfully')

  await pageOverview.clickChangeLinkForQuestionByName(
    'What are the site coordinates?'
  )
  await expect(editQuestionPage.optionalCheckbox).toBeChecked()
  await expect(editQuestionPage.giveInstructionsCheckbox).toBeChecked()
})

test('1.2.9.3 - should create a new form with OS Grid Reference field', async ({
  formPage,
  selectPageTypePage,
  selectQuestionTypePage,
  pageOverview,
  editQuestionPage
}) => {
  await formPage.addNewPageButton.click()

  await selectPageTypePage.choosePageType('question')

  await selectQuestionTypePage.selectQuestionType('location')
  await selectQuestionTypePage.selectSubtype('osGridReference')
  await selectQuestionTypePage.clickSaveAndContinue()

  await formPage.createWrittenAnswer('Enter OS grid reference', 'os-grid-ref')

  await pageOverview.verifySuccessBanner('Changes saved successfully')
  await pageOverview.verifyPageHeading('Page 1 overview')

  await pageOverview.clickChangeLinkForQuestionByName('Enter OS grid reference')

  await editQuestionPage.fillQuestionDetails(
    'Provide the OS grid reference',
    'For example. SK 123 456 or SK123456',
    'OS grid reference'
  )

  await editQuestionPage.setOptionalCheckbox(true)
  await editQuestionPage.setGiveInstructionsCheckbox(true)

  await editQuestionPage.clickSaveAndContinue()

  await pageOverview.verifySuccessBanner('Changes saved successfully')

  await pageOverview.clickChangeLinkForQuestionByName(
    'Provide the OS grid reference'
  )
  await expect(editQuestionPage.optionalCheckbox).toBeChecked()
  await expect(editQuestionPage.giveInstructionsCheckbox).toBeChecked()
})

test('1.2.9.4 - should create a new form with National Grid field number', async ({
  formPage,
  selectPageTypePage,
  selectQuestionTypePage,
  pageOverview,
  editQuestionPage
}) => {
  await formPage.addNewPageButton.click()

  await selectPageTypePage.choosePageType('question')

  await selectQuestionTypePage.selectQuestionType('location')
  await selectQuestionTypePage.selectSubtype('nationalGridFieldNumber')
  await selectQuestionTypePage.clickSaveAndContinue()

  await formPage.createWrittenAnswer(
    'Enter National Grid field number',
    'national-grid-field'
  )

  await pageOverview.verifySuccessBanner('Changes saved successfully')
  await pageOverview.verifyPageHeading('Page 1 overview')

  await pageOverview.clickChangeLinkForQuestionByName(
    'Enter National Grid field number'
  )

  await editQuestionPage.fillQuestionDetails(
    'What is the National Grid field number?',
    'For example. NT123456 or a 2-letter, 6-digit code',
    'National Grid field number'
  )

  await editQuestionPage.setOptionalCheckbox(true)
  await editQuestionPage.setGiveInstructionsCheckbox(true)

  await editQuestionPage.clickSaveAndContinue()

  await pageOverview.verifySuccessBanner('Changes saved successfully')

  await pageOverview.clickChangeLinkForQuestionByName(
    'What is the National Grid field number?'
  )
  await expect(editQuestionPage.optionalCheckbox).toBeChecked()
  await expect(editQuestionPage.giveInstructionsCheckbox).toBeChecked()
})

test('1.2.9.5 - should create a new form with OS Grid Reference field with SSSI', async ({
  formPage,
  selectPageTypePage,
  selectQuestionTypePage,
  pageOverview,
  editQuestionPage
}) => {
  await formPage.addNewPageButton.click()

  await selectPageTypePage.choosePageType('question')

  await selectQuestionTypePage.selectQuestionType('location')
  await selectQuestionTypePage.selectSubtype('osGridReference')
  await selectQuestionTypePage.clickSaveAndContinue()

  await formPage.createWrittenAnswer('Enter OS grid reference', 'os-grid-ref')

  await pageOverview.verifySuccessBanner('Changes saved successfully')
  await pageOverview.verifyPageHeading('Page 1 overview')

  await pageOverview.clickChangeLinkForQuestionByName('Enter OS grid reference')

  await editQuestionPage.fillQuestionDetails(
    'Provide the OS grid reference',
    'For example. SK 123 456 or SK123456',
    'OS grid reference'
  )

  await editQuestionPage.setOptionalCheckbox(true)
  await editQuestionPage.setGiveInstructionsCheckbox(true)
  await editQuestionPage.setSssiCheckbox(true)

  await editQuestionPage.clickSaveAndContinue()

  await pageOverview.verifySuccessBanner('Changes saved successfully')

  await pageOverview.clickChangeLinkForQuestionByName(
    'Provide the OS grid reference'
  )
  await expect(editQuestionPage.optionalCheckbox).toBeChecked()
  await expect(editQuestionPage.giveInstructionsCheckbox).toBeChecked()
  await expect(editQuestionPage.sssiCheckbox).toBeChecked()
})

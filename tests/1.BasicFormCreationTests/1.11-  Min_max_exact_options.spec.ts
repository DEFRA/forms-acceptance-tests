import { test, expect } from '~/tests/fixtures.js'

// Every test starts on a new draft form
test.beforeEach(async ({ page, draftForm }) => {
  await expect(page).toHaveURL(draftForm.pagesUrl)
})

test('1.11 - should allow minimum and maximum month year values', async ({
  formPage,
  selectPageTypePage,
  selectQuestionTypePage,
  pageOverview,
  page
}) => {
  await formPage.addNewPageButton.click()
  await selectPageTypePage.choosePageType('question')
  await selectQuestionTypePage.selectQuestionType('date')
  await selectQuestionTypePage.selectSubtype('monthYear')
  await selectQuestionTypePage.clickSaveAndContinue()

  await formPage.createWrittenAnswer('When did you enter UK', 'date of entry')
  await pageOverview.verifySuccessBanner('Changes saved successfully')

  await pageOverview.clickChangeLinkForQuestionByName('When did you enter UK')
  await page
    .getByText('Additional settings (optional)', { exact: true })
    .click()

  const firstDate = page
    .locator('fieldset')
    .filter({ hasText: 'First date' })
    .first()
  const secondDate = page
    .locator('fieldset')
    .filter({ hasText: 'Second date' })
    .first()

  await expect(
    page.getByText('If the date must be between two dates (optional)', {
      exact: true
    })
  ).toBeVisible()
  await expect(page.getByText('First date', { exact: true })).toBeVisible()
  await expect(page.getByText('Second date', { exact: true })).toBeVisible()

  await firstDate.getByLabel('Month').fill('1')
  await firstDate.getByLabel('Year').fill('2020')
  await secondDate.getByLabel('Month').fill('12')
  await secondDate.getByLabel('Year').fill('2024')

  await page.getByRole('button', { name: 'Save and continue' }).click()
  await pageOverview.verifySuccessBanner('Changes saved successfully')

  await pageOverview.clickChangeLinkForQuestionByName('When did you enter UK')
  await page
    .getByText('Additional settings (optional)', { exact: true })
    .click()

  await expect(firstDate.getByLabel('Month')).toHaveValue('01')
  await expect(firstDate.getByLabel('Year')).toHaveValue('2020')
  await expect(secondDate.getByLabel('Month')).toHaveValue('12')
  await expect(secondDate.getByLabel('Year')).toHaveValue('2024')
})

test('1.11a - should allow minimum and maximum date month year values', async ({
  formPage,
  selectPageTypePage,
  selectQuestionTypePage,
  pageOverview,
  page
}) => {
  await formPage.addNewPageButton.click()
  await selectPageTypePage.choosePageType('question')
  await selectQuestionTypePage.selectQuestionType('date')
  await selectQuestionTypePage.selectSubtype('dateMonthYear')
  await selectQuestionTypePage.clickSaveAndContinue()

  await formPage.createWrittenAnswer('What date did you start?', 'start date')
  await pageOverview.verifySuccessBanner('Changes saved successfully')

  await pageOverview.clickChangeLinkForQuestionByName(
    'What date did you start?'
  )
  await page
    .getByText('Additional settings (optional)', { exact: true })
    .click()

  const firstDate = page
    .locator('fieldset')
    .filter({ hasText: 'First date' })
    .first()
  const secondDate = page
    .locator('fieldset')
    .filter({ hasText: 'Second date' })
    .first()

  await firstDate.getByLabel('Day').fill('05')
  await firstDate.getByLabel('Month').fill('2')
  await firstDate.getByLabel('Year').fill('2020')
  await secondDate.getByLabel('Day').fill('15')
  await secondDate.getByLabel('Month').fill('11')
  await secondDate.getByLabel('Year').fill('2024')

  await page.getByRole('button', { name: 'Save and continue' }).click()
  await pageOverview.verifySuccessBanner('Changes saved successfully')

  await pageOverview.clickChangeLinkForQuestionByName(
    'What date did you start?'
  )
  await page
    .getByText('Additional settings (optional)', { exact: true })
    .click()

  await expect(firstDate.getByLabel('Day')).toHaveValue('05')
  await expect(firstDate.getByLabel('Month')).toHaveValue('02')
  await expect(firstDate.getByLabel('Year')).toHaveValue('2020')
  await expect(secondDate.getByLabel('Day')).toHaveValue('15')
  await expect(secondDate.getByLabel('Month')).toHaveValue('11')
  await expect(secondDate.getByLabel('Year')).toHaveValue('2024')
})

// Max days in the past / future tests
test('1.11c - should allow maximum days in the past and maximum days in the future (optional) for day/month/year', async ({
  formPage,
  selectPageTypePage,
  selectQuestionTypePage,
  pageOverview,
  page
}) => {
  await formPage.addNewPageButton.click()
  await selectPageTypePage.choosePageType('question')
  await selectQuestionTypePage.selectQuestionType('date')
  await selectQuestionTypePage.selectSubtype('dateMonthYear')
  await selectQuestionTypePage.clickSaveAndContinue()

  await formPage.createWrittenAnswer('When did the event happen?', 'event date')
  await pageOverview.verifySuccessBanner('Changes saved successfully')

  await pageOverview.clickChangeLinkForQuestionByName(
    'When did the event happen?'
  )
  await page
    .getByText('Additional settings (optional)', { exact: true })
    .click()

  // Use the visible labels for these fields and fill them
  const maxPastField = page.getByLabel('Max days in the past (optional)')
  const maxFutureField = page.getByLabel('Max days in the future (optional)')

  await maxPastField.fill('30')
  await maxFutureField.fill('60')

  await page.getByRole('button', { name: 'Save and continue' }).click()
  await pageOverview.verifySuccessBanner('Changes saved successfully')

  // Re-open and verify persisted values
  await pageOverview.clickChangeLinkForQuestionByName(
    'When did the event happen?'
  )
  await page
    .getByText('Additional settings (optional)', { exact: true })
    .click()

  await expect(page.getByLabel('Max days in the past (optional)')).toHaveValue(
    '30'
  )
  await expect(
    page.getByLabel('Max days in the future (optional)')
  ).toHaveValue('60')
})

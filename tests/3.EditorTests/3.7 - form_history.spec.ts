import { test, expect } from '~/tests/fixtures.js'
import { addWrittenQuestionPage } from '~/tests/3.EditorTests/utils.js'

test.use({ formNamePrefix: 'History test form' })

test('should show draft edit history after adding questions across edit sessions', async ({
  page,
  draftForm,
  formPage,
  selectPageTypePage,
  selectQuestionTypePage
}) => {
  // History comes through the audit queue, which can be minutes behind after a
  // parallel run, so allow time for it to catch up
  test.setTimeout(240_000)

  // First edit session: add 2 questions.
  await addWrittenQuestionPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'Question one?',
    'Q1'
  )
  await addWrittenQuestionPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'Question two?',
    'Q2'
  )

  // back to overview and edit again.
  await page.getByRole('link', { name: 'Back to form overview' }).click()
  await expect(page.getByRole('button', { name: 'Edit draft' })).toBeVisible()

  // second edit session: add 1 more question foi history
  await formPage.editDraft()
  await addWrittenQuestionPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'Question three?',
    'Q3'
  )

  // Verify history from form overview via the Form history page.
  await page.getByRole('link', { name: 'Back to form overview' }).click()
  await expect(page.getByRole('link', { name: 'Form history' })).toBeVisible()
  await page.getByRole('link', { name: 'Form history' }).click()

  await expect(page).toHaveURL(/\/history$/)
  await expect(
    page.getByRole('heading', { name: /Form history/ })
  ).toBeVisible()

  // as history can take some time to update, polling the page for up to 3 min
  await expect(async () => {
    await page.reload()
    await expect(page.locator('main')).toHaveText(
      /Draft edited|Edited the draft form/
    )
  }).toPass({
    timeout: 180_000,
    intervals: [2_000, 3_000, 5_000]
  })

  const historyText = await page.locator('main').innerText()
  expect(historyText).toMatch(/Form created/)
  expect(historyText).toMatch(/Draft edited|Edited the draft form/)
  expect(historyText).toContain(`Created a new form named '${draftForm.name}'`)

  // overview page
  await page.getByRole('link', { name: 'Back to form overview' }).click()

  // get the history panel
  // The overview's history panel lists recent events in a timeline
  await expect(
    page.getByRole('heading', { name: 'History', exact: true })
  ).toBeVisible()
  const timeline = page.locator('ol.app-timeline')
  await expect(timeline).toContainText(/Form created/)
  await expect(timeline).toContainText(/Draft edited|Edited the draft form/)
})

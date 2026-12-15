import type { Locator, Page } from '@playwright/test'
import { test, expect } from '~/tests/fixtures.js'
import { addWrittenQuestionPage } from '~/tests/3.EditorTests/utils.js'

/** A section's card on the sections page, found by its heading */
function sectionCard(page: Page, heading: string | Locator) {
  const title =
    typeof heading === 'string'
      ? page.getByRole('heading', { name: heading, exact: true })
      : heading
  return page.locator('.app-section-card', { has: title })
}

test.use({ formNamePrefix: 'Sections test form' })

test('should assign pages to Section One and Section Two', async ({
  page,
  draftForm,
  formPage,
  selectPageTypePage,
  selectQuestionTypePage
}) => {
  // Long test: near the 15 s default on a laptop, over it on the CI runner
  test.slow()
  await expect(page).toHaveURL(draftForm.pagesUrl)

  await addWrittenQuestionPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'Question One',
    'Q1 desc'
  )

  await addWrittenQuestionPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'Question Two',
    'Q2 desc'
  )

  await addWrittenQuestionPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'Question Three',
    'Q3 desc'
  )

  await page.getByRole('link', { name: 'Edit (Check your answers)' }).click()
  await expect(page).toHaveURL(/\/check-answers-settings$/)

  await page.getByRole('link', { name: 'Sections', exact: true }).click()
  await expect(page).toHaveURL(/\/check-answers-settings\/sections$/)

  await page
    .getByRole('textbox', { name: 'Section heading' })
    .fill('Section One')
  await page.getByRole('button', { name: '+ Add section heading' }).click()
  await expect(
    page.getByRole('heading', { name: 'Section 1: Section One' })
  ).toBeVisible()

  await page
    .getByRole('textbox', { name: 'Section heading' })
    .fill('Section Two')
  await page.getByRole('button', { name: '+ Add section heading' }).click()
  await expect(
    page.getByRole('heading', { name: 'Section 2: Section Two' })
  ).toBeVisible()

  const questionOneRow = page.locator('li', { hasText: 'Question One' }).first()
  await questionOneRow.locator('select').selectOption({ label: 'Section One' })
  await questionOneRow.getByRole('button', { name: 'Assign' }).click()

  const questionTwoRow = page.locator('li', { hasText: 'Question Two' }).first()
  await questionTwoRow.locator('select').selectOption({ label: 'Section One' })
  await questionTwoRow.getByRole('button', { name: 'Assign' }).click()

  const questionThreeRow = page
    .locator('li', { hasText: 'Question Three' })
    .first()
  await questionThreeRow
    .locator('select')
    .selectOption({ label: 'Section Two' })
  await questionThreeRow.getByRole('button', { name: 'Assign' }).click()

  const sectionOneAssigned = sectionCard(page, 'Section 1: Section One')
  await expect(sectionOneAssigned).toContainText('Question One')
  await expect(sectionOneAssigned).toContainText('Question Two')

  const sectionTwoAssigned = page.getByRole('heading', {
    name: 'Section 2: Section Two',
    exact: true
  })

  const sectionTwoParent = sectionCard(page, sectionTwoAssigned)
  await expect(sectionTwoParent).toContainText('Question Three')

  const previewPanel = page.locator('[role="tabpanel"]')
  await expect(previewPanel).toContainText('Section One')
  await expect(previewPanel).toContainText('Q1 desc')
  await expect(previewPanel).toContainText('Q2 desc')
  await expect(previewPanel).toContainText('Section Two')
  await expect(previewPanel).toContainText('Q3 desc')
})

test('should reassign a question from Section One to Section Two', async ({
  page,
  draftForm,
  formPage,
  selectPageTypePage,
  selectQuestionTypePage
}) => {
  // Long test: near the 15 s default on a laptop, over it on the CI runner
  test.slow()
  await expect(page).toHaveURL(draftForm.pagesUrl)

  await addWrittenQuestionPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'Question One',
    'Q1 desc'
  )

  await addWrittenQuestionPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'Question Two',
    'Q2 desc'
  )

  await addWrittenQuestionPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'Question Three',
    'Q3 desc'
  )

  await page.getByRole('link', { name: 'Edit (Check your answers)' }).click()
  await page.getByRole('link', { name: 'Sections', exact: true }).click()
  await expect(page).toHaveURL(/\/check-answers-settings\/sections$/)

  await page
    .getByRole('textbox', { name: 'Section heading' })
    .fill('Section One')
  await page.getByRole('button', { name: '+ Add section heading' }).click()
  await expect(
    page.getByRole('heading', { name: 'Section 1: Section One' })
  ).toBeVisible()

  await page
    .getByRole('textbox', { name: 'Section heading' })
    .fill('Section Two')
  await page.getByRole('button', { name: '+ Add section heading' }).click()
  await expect(
    page.getByRole('heading', { name: 'Section 2: Section Two' })
  ).toBeVisible()

  // assign question one and two to section one, question three to section two
  const questionOneRow = page.locator('li', { hasText: 'Question One' }).first()
  await questionOneRow.locator('select').selectOption({ label: 'Section One' })
  await questionOneRow.getByRole('button', { name: 'Assign' }).click()

  const questionTwoRow = page.locator('li', { hasText: 'Question Two' }).first()
  await questionTwoRow.locator('select').selectOption({ label: 'Section One' })
  await questionTwoRow.getByRole('button', { name: 'Assign' }).click()

  const questionThreeRow = page
    .locator('li', { hasText: 'Question Three' })
    .first()
  await questionThreeRow
    .locator('select')
    .selectOption({ label: 'Section Two' })
  await questionThreeRow.getByRole('button', { name: 'Assign' }).click()

  const sectionOneAssigned = page.getByRole('heading', {
    name: 'Section 1: Section One',
    exact: true
  })

  const sectionTwoAssigned = page.getByRole('heading', {
    name: 'Section 2: Section Two',
    exact: true
  })

  const sectionOneParent = sectionCard(page, sectionOneAssigned)
  const sectionTwoParent = sectionCard(page, sectionTwoAssigned)

  await expect(sectionOneParent).toContainText('Question One')
  await expect(sectionOneParent).toContainText('Question Two')

  await sectionCard(page, sectionOneAssigned)
    .locator('li', { hasText: 'Question Two' })
    .getByRole('button', { name: 'Unassign' })
    .click()

  const questionTwoUnassignedRow = page
    .locator('li', { hasText: 'Question Two' })
    .first()
  await questionTwoUnassignedRow
    .locator('select')
    .selectOption({ label: 'Section Two' })
  await questionTwoUnassignedRow.getByRole('button', { name: 'Assign' }).click()

  await expect(sectionOneParent).toContainText('Question One')
  await expect(sectionOneParent).not.toContainText('Question Two')

  await expect(sectionTwoParent).toContainText('Question Two')
  await expect(sectionTwoParent).toContainText('Question Three')

  const previewPanel = page.locator('[role="tabpanel"]')
  await expect(previewPanel).toContainText('Section One')
  await expect(previewPanel).toContainText('Q1 desc')
  await expect(previewPanel).toContainText('Section Two')
  await expect(previewPanel).toContainText('Q2 desc')
  await expect(previewPanel).toContainText('Q3 desc')
})

test('should be able to reorder sections', async ({
  page,
  draftForm,
  formPage,
  selectPageTypePage,
  selectQuestionTypePage
}) => {
  // Long test: near the 15 s default on a laptop, over it on the CI runner
  test.slow()
  await expect(page).toHaveURL(draftForm.pagesUrl)

  await addWrittenQuestionPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'Question One',
    'Q1 desc'
  )

  await addWrittenQuestionPage(
    formPage,
    selectPageTypePage,
    selectQuestionTypePage,
    'Question Two',
    'Q2 desc'
  )

  await page.getByRole('link', { name: 'Edit (Check your answers)' }).click()
  await page.getByRole('link', { name: 'Sections', exact: true }).click()

  await page
    .getByRole('textbox', { name: 'Section heading' })
    .fill('Section One')
  await page.getByRole('button', { name: '+ Add section heading' }).click()
  await expect(
    page.getByRole('heading', { name: 'Section 1: Section One' })
  ).toBeVisible()

  await page
    .getByRole('textbox', { name: 'Section heading' })
    .fill('Section Two')
  await page.getByRole('button', { name: '+ Add section heading' }).click()
  await expect(
    page.getByRole('heading', { name: 'Section 2: Section Two' })
  ).toBeVisible()

  // assign quetion one to section one, question two to section two
  const questionOneRow = page.locator('li', { hasText: 'Question One' }).first()
  await questionOneRow.locator('select').selectOption({ label: 'Section One' })
  await questionOneRow.getByRole('button', { name: 'Assign' }).click()

  const questionTwoRow = page.locator('li', { hasText: 'Question Two' }).first()
  await questionTwoRow.locator('select').selectOption({ label: 'Section Two' })
  await questionTwoRow.getByRole('button', { name: 'Assign' }).click()

  const sectionOneAssigned = sectionCard(page, 'Section 1: Section One')
  await expect(sectionOneAssigned).toContainText('Question One')

  const sectionTwoAssigned = page.getByRole('heading', {
    name: 'Section 2: Section Two',
    exact: true
  })

  const sectionTwoParent = sectionCard(page, sectionTwoAssigned)
  await expect(sectionTwoParent).not.toContainText('Question One')
  await expect(sectionTwoParent).toContainText('Question Two')
  // reorder sections
  await page
    .getByRole('button', { name: 'Re-order sections', exact: true })
    .click()
  await page.waitForURL('**/sections-reorder**')
  // move section1 down
  await page
    .locator('li', { hasText: 'Section 1: Section One' })
    .getByRole('button', { name: 'Down' })
    .click()
  await page.getByRole('button', { name: 'Save changes' }).click()

  // back to sections page and verify section two is now above section one
  await expect(
    page.getByRole('heading', { name: 'Section 1: Section Two' })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Section 2: Section One' })
  ).toBeVisible()
})

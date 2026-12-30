import { test, expect } from '~/tests/fixtures.js'
import { runAccessibilityCheck } from '~/tests/2.Accessibility/accessibilityChecker.js'
import {
  assertHeadingHierarchy,
  assertNoHiddenFocusableElementsInTabOrder
} from '~/tests/2.Accessibility/customA11yAssertions.js'
import { addWrittenQuestionPage } from '~/tests/3.EditorTests/utils.js'

test.use({ formNamePrefix: 'Copy page accessibility' })

// Applies to fixtures as well as the test, so creating the form is not held
// to the 15 second global timeout
test.describe.configure({ timeout: 90_000 })

test(
  'copy page confirmation and success banner have no WCAG 2.2 AA violations',
  { tag: '@accessibility' },
  async (
    {
      page,
      draftForm,
      formPage,
      selectPageTypePage,
      selectQuestionTypePage,
      pageOverview,
      copyPageConfirmationPage
    },
    testInfo
  ) => {
    await expect(page).toHaveURL(draftForm.pagesUrl)
    await addWrittenQuestionPage(
      formPage,
      selectPageTypePage,
      selectQuestionTypePage,
      'What is your name?',
      'name'
    )
    await page.getByRole('link', { name: 'Edit page' }).first().click()

    await pageOverview.copyPageButton.click()
    await expect(copyPageConfirmationPage.copyPageButton).toBeVisible()
    await runAccessibilityCheck(page, testInfo, 'copy-page-confirmation')
    await assertNoHiddenFocusableElementsInTabOrder(page)
    await assertHeadingHierarchy(page)

    await copyPageConfirmationPage.confirm()
    await expect(pageOverview.pageCopiedBanner).toBeVisible()
    await runAccessibilityCheck(page, testInfo, 'copy-page-success')
    await assertNoHiddenFocusableElementsInTabOrder(page)
  }
)

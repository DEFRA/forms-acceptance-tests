import { test as base } from '@playwright/test'
import { CopyPageConfirmationPage } from '~/pages/CopyPageConfirmationPage.js'
import { EditQuestionPage } from '~/pages/EditQuestionPage.js'
import { FormPage } from '~/pages/FormPage.js'
import { GuidancePage } from '~/pages/GuidancePage.js'
import { PageOverview } from '~/pages/PageOverview.js'
import { SelectPageTypePage } from '~/pages/SelectPageTypePage.js'
import { SelectQuestionTypePage } from '~/pages/SelectQuestionTypePage.js'
import {
  createDraftForm,
  createForm,
  uniqueName,
  type DraftForm,
  type NewForm
} from '~/tests/utils/forms.js'

export { expect } from '@playwright/test'
export {
  uniqueName,
  type DraftForm,
  type NewForm
} from '~/tests/utils/forms.js'

type Fixtures = {
  formPage: FormPage
  selectPageTypePage: SelectPageTypePage
  selectQuestionTypePage: SelectQuestionTypePage
  pageOverview: PageOverview
  editQuestionPage: EditQuestionPage
  guidancePage: GuidancePage
  copyPageConfirmationPage: CopyPageConfirmationPage
  /**
   * A new draft form, with the browser on its "Add and edit pages". Created
   * only for tests that ask for it.
   *
   * To start every test in a file on a new form, ask for it in a beforeEach:
   *
   *   test.beforeEach(async ({ page, draftForm }) => {
   *     await expect(page).toHaveURL(draftForm.pagesUrl)
   *   })
   *
   * The check always passes; it is there so the hook uses draftForm.
   */
  draftForm: DraftForm
  /**
   * A new form, with the browser left on its overview. For tests of the
   * overview (form details, terms and conditions) that don't need the
   * draft editor. Ask for it the same way as draftForm:
   *
   *   test.beforeEach(async ({ page, newForm }) => {
   *     await expect(page).toHaveURL(newForm.overviewUrl)
   *   })
   */
  newForm: NewForm
}

type Options = {
  /** Start of the draftForm name. Change it with test.use({ formNamePrefix }) */
  formNamePrefix: string
}

/**
 * Import test and expect from here, not from @playwright/test, to get the
 * shared page objects and draftForm.
 */
export const test = base.extend<Fixtures & Options>({
  formNamePrefix: ['Automated test - Playwright form', { option: true }],

  formPage: async ({ page }, use) => {
    await use(new FormPage(page))
  },
  selectPageTypePage: async ({ page }, use) => {
    await use(new SelectPageTypePage(page))
  },
  selectQuestionTypePage: async ({ page }, use) => {
    await use(new SelectQuestionTypePage(page))
  },
  pageOverview: async ({ page }, use) => {
    await use(new PageOverview(page))
  },
  editQuestionPage: async ({ page }, use) => {
    await use(new EditQuestionPage(page))
  },
  guidancePage: async ({ page }, use) => {
    await use(new GuidancePage(page))
  },
  copyPageConfirmationPage: async ({ page }, use) => {
    await use(new CopyPageConfirmationPage(page))
  },

  draftForm: async ({ page, formNamePrefix }, use, testInfo) => {
    // Through the UI for now. Moving this to the forms-manager API later
    // won't need any spec to change.
    await use(await createDraftForm(page, uniqueName(formNamePrefix), testInfo))
  },

  newForm: async ({ page, formNamePrefix }, use, testInfo) => {
    await use(await createForm(page, uniqueName(formNamePrefix), testInfo))
  }
})

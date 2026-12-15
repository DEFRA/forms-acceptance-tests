import { expect, type Page, type TestInfo } from '@playwright/test'
import { FormPage } from '~/pages/FormPage.js'

/**
 * A form name no other test will use: the prefix and 8 random digits.
 */
export function uniqueName(prefix: string) {
  const digits = Math.floor(Math.random() * 1e8)
    .toString()
    .padStart(8, '0')
  return `${prefix} ${digits}`
}

export type NewForm = {
  /** The form name as entered */
  name: string
  /** The form's slug, taken from the overview URL */
  slug: string
  /** The form overview URL */
  overviewUrl: string
}

export type DraftForm = NewForm & {
  /** The draft's "Add and edit pages" URL */
  pagesUrl: string
}

/**
 * Creates a form with the default organisation and team, and leaves the
 * browser on the form overview. Pass testInfo to list the form in the test
 * report.
 */
export async function createForm(
  page: Page,
  name: string,
  testInfo?: TestInfo
): Promise<NewForm> {
  const formPage = new FormPage(page)
  await formPage.goTo()
  await formPage.enterFormName(name, testInfo)
  await formPage.selectRadioOption('Environment Agency')
  await formPage.fillTeamDetails('Team A', 'test@test.gov.uk')
  await expect(formPage.editDraftButton).toBeVisible()

  const overviewUrl = page.url()
  const slug = /\/library\/([^/?#]+)/.exec(overviewUrl)?.[1]
  if (!slug) {
    throw new Error(`Could not find the form slug in ${overviewUrl}`)
  }

  return { name, slug, overviewUrl }
}

/**
 * Creates a form with the default organisation and team, then opens its
 * draft editor on "Add and edit pages". Pass testInfo to list the form in
 * the test report.
 */
export async function createDraftForm(
  page: Page,
  name: string,
  testInfo?: TestInfo
): Promise<DraftForm> {
  const form = await createForm(page, name, testInfo)
  await new FormPage(page).editDraft()
  await page.waitForURL('**/editor-v2/pages**')

  return { ...form, pagesUrl: page.url() }
}

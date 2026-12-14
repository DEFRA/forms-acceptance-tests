import type { Page, TestInfo } from '@playwright/test'
import { FormPage } from '~/pages/FormPage.js'

export type DraftForm = {
  /** The form name as entered */
  name: string
  /** The form's slug, taken from the editor URL */
  slug: string
  /** The draft's "Add and edit pages" URL */
  pagesUrl: string
}

/**
 * A form name no other test will use: the prefix and 8 random digits.
 */
export function uniqueName(prefix: string) {
  const digits = Math.floor(Math.random() * 1e8)
    .toString()
    .padStart(8, '0')
  return `${prefix} ${digits}`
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
  const formPage = new FormPage(page)
  await formPage.goTo()
  await formPage.enterFormName(name, testInfo)
  await formPage.selectRadioOption('Environment Agency')
  await formPage.fillTeamDetails('Team A', 'test@test.gov.uk')
  await formPage.editDraft()
  await page.waitForURL('**/editor-v2/pages**')

  const pagesUrl = page.url()
  const slug = /\/library\/([^/?#]+)/.exec(pagesUrl)?.[1]
  if (!slug) {
    throw new Error(`Could not find the form slug in ${pagesUrl}`)
  }

  return { name, slug, pagesUrl }
}

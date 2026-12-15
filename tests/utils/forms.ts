import { expect, type Page, type TestInfo } from '@playwright/test'
import { createFormViaApi } from '~/tests/utils/manager.js'
import { recordCreatedForm } from '~/tests/utils/reporting.js'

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
 * Creates a form with the default organisation and team through
 * forms-manager, and opens its overview. Global teardown deletes it after the
 * run. Pass testInfo to list the form in the test report.
 *
 * Tests of the create-form journey itself (1.01, 1.03, accessibility) go
 * through the designer screens instead.
 */
export async function createForm(
  page: Page,
  name: string,
  testInfo?: TestInfo
): Promise<NewForm> {
  const { slug } = await createFormViaApi(name)
  await page.goto(`/library/${slug}`)
  await expect(page.getByRole('button', { name: 'Edit draft' })).toBeVisible()

  if (testInfo) {
    await recordCreatedForm(testInfo, { name, url: page.url() })
  }

  return { name, slug, overviewUrl: page.url() }
}

/**
 * Creates a form with the default organisation and team through
 * forms-manager, and opens its draft editor on "Add and edit pages". Global
 * teardown deletes it after the run. Pass testInfo to list the form in the
 * test report.
 */
export async function createDraftForm(
  page: Page,
  name: string,
  testInfo?: TestInfo
): Promise<DraftForm> {
  const form = await createForm(page, name, testInfo)
  await page.goto(`/library/${form.slug}/editor-v2/pages`)
  await expect(page.getByRole('button', { name: 'Add new page' })).toBeVisible()

  return { ...form, pagesUrl: page.url() }
}

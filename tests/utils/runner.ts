import type { Page } from '@playwright/test'

/**
 * The page's error summary in the runner. The designer's preview panel renders
 * its own error summary too, so only match the one GOV.UK Frontend
 * initialises for the page.
 */
export function errorSummary(page: Page) {
  return page.locator('[data-module="govuk-error-summary"]')
}

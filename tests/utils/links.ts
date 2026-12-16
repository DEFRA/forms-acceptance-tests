import { expect, type Locator } from '@playwright/test'

/**
 * Waits until the link has an href, then returns it. For links a test
 * follows later, such as the preview or live form link.
 */
export async function getHref(link: Locator): Promise<string> {
  await expect(link).toHaveAttribute('href', /.+/)
  return (await link.getAttribute('href')) as string
}

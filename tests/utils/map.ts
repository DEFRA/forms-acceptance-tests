import { expect, type Page } from '@playwright/test'

/**
 * Closes the map's "How to use this map" help if it is open. The map can open
 * it after the page has loaded, so keep closing it until it stays closed.
 */
export async function closeMapHelpOverlay(page: Page) {
  const overlay = page.getByRole('dialog', { name: 'How to use this map' })
  await expect(async () => {
    if (await overlay.isVisible()) {
      await overlay
        .getByRole('button', { name: 'Close How to use this map' })
        .click()
    }
    await expect(overlay).toBeHidden({ timeout: 1_000 })
  }).toPass({ timeout: 15_000 })
}

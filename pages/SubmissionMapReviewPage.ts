import { Page, Locator, expect } from '@playwright/test'

// interactive-map renamed this class in 0.0.56. Matching both names keeps these
// tests passing for services on either side of that upgrade
const MAP_SEARCH_BUTTON =
  'button.im-c-map-button:is(.im-c-search-open-button, .im-c-map-button--search)'

export class SubmissionMapReviewPage {
  readonly page: Page
  readonly mainHeading: Locator
  readonly lede: Locator

  constructor(page: Page) {
    this.page = page
    this.mainHeading = page.getByRole('heading')
    this.lede = page.getByText('Submitted on 07 August 2026 at 5:41pm', {
      exact: true
    })
  }

  async verifyMainHeading(name: string) {
    await expect(this.page.getByRole('heading', { name })).toBeVisible()
  }

  async verifyLocationMap(type: MapReviewLocationType, count: number = 1) {
    const mapContainer = this.page.locator(
      `div.app-location-field--preview[data-locationtype="${type}"]`
    )
    if (count > 1) {
      await expect(mapContainer).toHaveCount(count)
    } else {
      await expect(mapContainer).toBeVisible()
    }

    return mapContainer
  }

  async verifyLocationMapLayers(
    map: Locator,
    mapLayers: string[],
    count: number = 1
  ) {
    if (count > 1) {
      for (let i = 0; i < count; i++) {
        await expect(map.nth(i)).toHaveAttribute(
          'data-maplayers',
          mapLayers.join(',') || ''
        )
      }
    } else {
      await expect(map).toHaveAttribute(
        'data-maplayers',
        mapLayers.join(',') || ''
      )
    }
  }

  async verifyGeospatialMap(count: number = 1) {
    const mapContainer = this.page.locator(`div.app-geospatial-field--preview`)

    if (count > 1) {
      await expect(mapContainer).toHaveCount(count)
    } else {
      await expect(mapContainer).toBeVisible()
    }

    return mapContainer
  }

  /**
   * Verify the JavaScript functionality of the map by checking for the presence of the map canvas and search button.
   * If the count is greater than 1, it will check for the count of these elements.
   * Otherwise, it will check for their visibility.
   * @param map - the map locator
   * @param count - the count
   */
  async verifyMapJS(map: Locator, count: number = 1) {
    if (count > 1) {
      // toHaveCount retries until the maps have loaded
      await expect(map.locator('canvas.maplibregl-canvas')).toHaveCount(count)
      await expect(map.locator(MAP_SEARCH_BUTTON)).toHaveCount(count)
    } else {
      await expect(map.locator('canvas.maplibregl-canvas')).toBeVisible()
      await expect(map.locator(MAP_SEARCH_BUTTON)).toBeVisible()
    }
  }
}

export type MapReviewLocationType =
  | 'eastingnorthingfield'
  | 'latlongfield'
  | 'osgridreffield'

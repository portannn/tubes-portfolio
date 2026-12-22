/**
 * Visual assets (device frame + screenshot paths in `public/`) keyed by project `id`.
 * Used both by the Welcome screen's Featured Projects carousel and by `DetailPage.vue`
 * so every project that has screenshots displays them on its detail page as well.
 */
export const PROJECT_VISUALS = {
  'car-dealer-marketplace': {
    platform: 'web',
    screenshots: [
      '/projects/car-dealer-marketplace/01-homepage-hero.png',
      '/projects/car-dealer-marketplace/02-homepage-catalog-grid.png',
      '/projects/car-dealer-marketplace/03-search-and-filter.png',
      '/projects/car-dealer-marketplace/04-car-detail.png',
      '/projects/car-dealer-marketplace/05-login.png',
      '/projects/car-dealer-marketplace/06-seller-dashboard.png',
      '/projects/car-dealer-marketplace/07-jual-mobil-nhtsa.png',
      '/projects/car-dealer-marketplace/08-transaksi-buyer.png',
      '/projects/car-dealer-marketplace/09-admin-panel.png',
    ],
  },
  gymbro: {
    platform: 'mobile',
    screenshots: ['/projects/gymbro/1.jpg', '/projects/gymbro/2.png'],
  },
  edura: {
    platform: 'mobile',
    screenshots: ['/projects/edura/1.jpg', '/projects/edura/2.png'],
  },
  '4-abadi-portfolio': {
    platform: 'web',
    screenshots: [
      '/projects/4-abadi-portfolio/01-select.png',
      '/projects/4-abadi-portfolio/02-portfolio.png',
    ],
  },
}

/**
 * The three projects shown in the carousel on the welcome screen, in order.
 * Car Dealer Marketplace shows 2 highlight screens here; all 9 appear on its detail page.
 */
export const FEATURED_PROJECTS = [
  {
    id: 'car-dealer-marketplace',
    platform: 'web',
    screenshots: PROJECT_VISUALS['car-dealer-marketplace'].screenshots.slice(0, 2),
  },
  { id: 'gymbro', ...PROJECT_VISUALS.gymbro },
  { id: 'edura', ...PROJECT_VISUALS.edura },
]

/**
 * Resolves `{ platform, screenshots }` for any project that has images (from the project record
 * itself or from `PROJECT_VISUALS`), or `null` when the project has no screenshots yet.
 */
export function getProjectVisuals(project) {
  if (!project) return null
  const preset = PROJECT_VISUALS[project.id]
  const screenshots = project.screenshots?.length ? project.screenshots : preset?.screenshots
  if (!screenshots?.length) return null
  const inferredPlatform =
    project.groups?.includes('Mobile') && !project.groups?.includes('Web') ? 'mobile' : 'web'
  const platform = project.platform || preset?.platform || inferredPlatform
  return { platform, screenshots }
}

/**
 * The three projects shown in the carousel on the welcome screen, in order.
 *
 *   id           `id` of a project in characters.js
 *   platform     'web' (browser frame) or 'mobile' (phone frame)
 *   screenshots  images in public/, e.g. ['/projects/gymbro/1.png', '/projects/gymbro/2.png'].
 *                While the list is empty, the frame shows a "screenshot coming soon" placeholder.
 *
 * Web screenshots look best in landscape (16:10), app screenshots in portrait (phone size).
 */
export const FEATURED_PROJECTS = [
  { id: 'car-dealer-marketplace', platform: 'web', screenshots: [] },
  { id: 'gymbro', platform: 'mobile', screenshots: [] },
  { id: 'edura', platform: 'mobile', screenshots: [] },
]

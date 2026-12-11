/**
 * Dashboard Feature — loaders for code split by mode.
 *
 * Route pages import this small entry instead of the barrel, so a page opened
 * in one mode does not load the other mode's code. Each loader is a chunk.
 */
import type { MainTabId } from './domain/mainTabs'
import { loadMainView } from './skins/embedded/mainLoaders'

export { resolveMainTab, type MainTabId } from './domain/mainTabs'

export const loadMainEmbeddedSkin = () =>
  import('./skins/embedded/MainEmbeddedSkin')

export const loadDashboardEmbeddedShellSkeleton = () =>
  import('./skins/embedded/DashboardEmbeddedShellSkeleton')

/**
 * Starts loading the embedded main page and the view it opens on, while the
 * session is still being set up.
 */
export function preloadMainEmbedded(tab: MainTabId) {
  void loadMainEmbeddedSkin()
  void loadMainView(tab)
}

import type { MainTabId } from '../../domain/mainTabs'

/** The two views of the embedded main page load as separate chunks. */
export const loadOverviewView = () => import('./OverviewEmbedded')
export const loadConfirmationsView = () => import('./ConfirmationsEmbedded')

export const loadMainView = (tab: MainTabId) =>
  tab === 'metrics' ? loadOverviewView() : loadConfirmationsView()

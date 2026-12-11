/**
 * Settings Feature — loaders for code split by mode.
 *
 * The settings route imports this small entry instead of the barrel, so a
 * page opened in one mode does not load the other mode's code.
 */

export const loadSettingsEmbeddedPage = () =>
  import('./skins/embedded/settings-page/SettingsEmbeddedPage')

export const loadSettingsEmbeddedSkeleton = () =>
  import('./skins/embedded/settings-page/SettingsEmbeddedSkeleton')

export const loadSettingsStandalonePage = () =>
  import('./skins/standalone/settings-page/SettingsStandalonePage')

export const loadSettingsStandaloneSkeleton = () =>
  import('./skins/standalone/settings-page/SettingsStandaloneSkeleton')

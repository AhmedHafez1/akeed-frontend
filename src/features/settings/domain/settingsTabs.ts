export type SettingsTabId =
  | 'message'
  | 'timing'
  | 'shipping'
  | 'deposit'
  | 'plan'
  | 'whatsapp'

/**
 * `shipping` is shown only where the backend sends the shipping fields,
 * `deposit` only where it sends the deposit settings.
 */
export const SETTINGS_TABS: SettingsTabId[] = [
  'message',
  'timing',
  'shipping',
  'deposit',
  'plan',
  'whatsapp',
]

/** Tabs that hold no form fields: never dirty, never behind the save bar. */
export const FORMLESS_SETTINGS_TABS: readonly string[] = [
  'plan',
  'api-keys',
  'whatsapp',
  'webhooks',
]

/**
 * Every `?tab=` value that has ever linked into Settings, mapped to the tab
 * that now holds its fields. The four-tab layout (store, confirmation,
 * message-preview, billing) and the older ids are kept so dashboard banners,
 * onboarding and bookmarked admin URLs keep landing in the right place.
 */
export const SETTINGS_TAB_ALIASES: Partial<Record<string, SettingsTabId>> = {
  store: 'message',
  settings: 'message',
  'message-preview': 'message',
  'message-template': 'message',
  templates: 'message',
  confirmation: 'timing',
  'confirmation-config': 'timing',
  automation: 'timing',
  billing: 'plan',
  subscription: 'plan',
  'whatsapp-number': 'whatsapp',
  'own-number': 'whatsapp',
  sender: 'whatsapp',
}

export function resolveSettingsTab(
  tabParam: string | null | undefined
): SettingsTabId {
  if (!tabParam) {
    return 'message'
  }

  if (SETTINGS_TABS.includes(tabParam as SettingsTabId)) {
    return tabParam as SettingsTabId
  }

  return SETTINGS_TAB_ALIASES[tabParam] ?? 'message'
}

/**
 * The standalone app has no plan tab; its third tab holds the order source,
 * its fourth the server API keys, its fifth the merchant's own WhatsApp
 * number and its sixth the outbound webhook. Only the first three hold form
 * fields.
 */
export type StandaloneSettingsTabId =
  | 'message'
  | 'timing'
  | 'store'
  | 'api-keys'
  | 'whatsapp'
  | 'webhooks'

export const STANDALONE_SETTINGS_TABS: StandaloneSettingsTabId[] = [
  'message',
  'timing',
  'store',
  'api-keys',
  'whatsapp',
  'webhooks',
]

/** Where a standalone Settings URL leads: one of its tabs, or `/billing`. */
export type StandaloneSettingsDestination =
  | { kind: 'tab'; tab: StandaloneSettingsTabId }
  | { kind: 'billing' }

/**
 * Older standalone links: the `?section=` ids of the previous layout, the
 * Templates page, and the ids shared with the embedded app.
 */
const STANDALONE_SETTINGS_TAB_ALIASES: Partial<
  Record<string, StandaloneSettingsTabId>
> = {
  general: 'message',
  templates: 'message',
  'message-preview': 'message',
  automation: 'timing',
  confirmation: 'timing',
  'whatsapp-number': 'whatsapp',
  'own-number': 'whatsapp',
  sender: 'whatsapp',
}

/** Standalone billing is credits on a page of its own, not a Settings tab. */
const STANDALONE_BILLING_PARAMS: readonly string[] = ['billing', 'plan']

/** `?tab=` wins; `?section=` is read only for links written before it. */
export function resolveStandaloneSettingsTab(params: {
  tab?: string | null
  section?: string | null
}): StandaloneSettingsDestination {
  const param = params.tab || params.section
  if (!param) return { kind: 'tab', tab: 'message' }
  if (STANDALONE_BILLING_PARAMS.includes(param)) return { kind: 'billing' }
  if (STANDALONE_SETTINGS_TABS.includes(param as StandaloneSettingsTabId)) {
    return { kind: 'tab', tab: param as StandaloneSettingsTabId }
  }
  return {
    kind: 'tab',
    tab: STANDALONE_SETTINGS_TAB_ALIASES[param] ?? 'message',
  }
}

/**
 * True when a standalone Settings URL needs no rewrite: no leftover
 * `?section=`, and `?tab=` either absent or one of the current tabs.
 */
export function isCanonicalStandaloneSettingsUrl(params: {
  tab?: string | null
  section?: string | null
}): boolean {
  if (params.section !== null && params.section !== undefined) return false
  return (
    params.tab === null ||
    params.tab === undefined ||
    STANDALONE_SETTINGS_TABS.includes(params.tab as StandaloneSettingsTabId)
  )
}

/** True when the URL already names a current tab, so no redirect is needed. */
export function isCanonicalSettingsTab(
  tabParam: string | null | undefined
): boolean {
  return (
    tabParam === null ||
    tabParam === undefined ||
    SETTINGS_TABS.includes(tabParam as SettingsTabId)
  )
}

/**
 * The tab index a key moves to in a settings tab strip, or undefined for any
 * other key. The arrow keys follow the reading direction and wrap around.
 */
export function settingsTabKeyTarget(
  key: string,
  index: number,
  count: number,
  rtl: boolean
): number | undefined {
  const targets: Record<string, number> = {
    [rtl ? 'ArrowLeft' : 'ArrowRight']: (index + 1) % count,
    [rtl ? 'ArrowRight' : 'ArrowLeft']: (index - 1 + count) % count,
    Home: 0,
    End: count - 1,
  }
  return targets[key]
}

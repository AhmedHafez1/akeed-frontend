import { describe, expect, it } from 'vitest'
import {
  isCanonicalSettingsTab,
  isCanonicalStandaloneSettingsUrl,
  resolveSettingsTab,
  resolveStandaloneSettingsTab,
  settingsTabKeyTarget,
} from './settingsTabs'

describe('resolveStandaloneSettingsTab', () => {
  it.each([
    [{}, 'message'],
    [{ tab: null, section: null }, 'message'],
    [{ tab: 'message' }, 'message'],
    [{ tab: 'timing' }, 'timing'],
    [{ tab: 'store' }, 'store'],
    [{ tab: 'api-keys' }, 'api-keys'],
    [{ tab: 'whatsapp' }, 'whatsapp'],
    [{ tab: 'own-number' }, 'whatsapp'],
    [{ section: 'sender' }, 'whatsapp'],
    // The previous layout's `?section=` ids.
    [{ section: 'general' }, 'message'],
    [{ section: 'automation' }, 'timing'],
    // Ids shared with the embedded app and the old Templates page.
    [{ tab: 'automation' }, 'timing'],
    [{ tab: 'confirmation' }, 'timing'],
    [{ tab: 'templates' }, 'message'],
    [{ tab: 'message-preview' }, 'message'],
    [{ section: 'templates' }, 'message'],
    [{ tab: 'unknown' }, 'message'],
    [{ section: 'unknown' }, 'message'],
    // `?tab=` wins over a leftover `?section=`.
    [{ tab: 'store', section: 'automation' }, 'store'],
    [{ tab: 'timing', section: 'billing' }, 'timing'],
    [{ tab: '', section: 'automation' }, 'timing'],
  ] as const)('opens %o on the %s tab', (params, tab) => {
    expect(resolveStandaloneSettingsTab(params)).toEqual({ kind: 'tab', tab })
  })

  it.each([
    [{ section: 'billing' }],
    [{ tab: 'billing' }],
    [{ tab: 'plan' }],
    [{ tab: 'plan', section: 'general' }],
  ] as const)('sends %o to the billing page', (params) => {
    expect(resolveStandaloneSettingsTab(params)).toEqual({ kind: 'billing' })
  })
})

describe('isCanonicalStandaloneSettingsUrl', () => {
  it.each([
    [{}, true],
    [{ tab: null, section: null }, true],
    [{ tab: 'message' }, true],
    [{ tab: 'store' }, true],
    [{ tab: 'api-keys' }, true],
    // Legacy ids, the billing aliases and any `?section=` get rewritten.
    [{ tab: 'templates' }, false],
    [{ tab: 'plan' }, false],
    [{ tab: '' }, false],
    [{ section: 'general' }, false],
    [{ tab: 'timing', section: 'automation' }, false],
  ] as const)('reports %o as canonical: %s', (params, canonical) => {
    expect(isCanonicalStandaloneSettingsUrl(params)).toBe(canonical)
  })
})

describe('resolveSettingsTab', () => {
  it.each([
    [null, 'message'],
    ['message', 'message'],
    ['timing', 'timing'],
    ['plan', 'plan'],
    ['whatsapp', 'whatsapp'],
    ['whatsapp-number', 'whatsapp'],
    ['sender', 'whatsapp'],
    // The four-tab layout and older ids keep landing on their fields.
    ['store', 'message'],
    ['settings', 'message'],
    ['message-preview', 'message'],
    ['message-template', 'message'],
    ['confirmation', 'timing'],
    ['confirmation-config', 'timing'],
    ['billing', 'plan'],
    ['unknown', 'message'],
    // The API keys tab exists only in the standalone app.
    ['api-keys', 'message'],
  ] as const)('maps %s to %s', (param, tab) => {
    expect(resolveSettingsTab(param)).toBe(tab)
  })

  it('only treats current ids (or none) as canonical', () => {
    expect(isCanonicalSettingsTab(null)).toBe(true)
    expect(isCanonicalSettingsTab('timing')).toBe(true)
    expect(isCanonicalSettingsTab('billing')).toBe(false)
    expect(isCanonicalSettingsTab('store')).toBe(false)
  })
})

describe('settingsTabKeyTarget', () => {
  it('moves with the reading direction and wraps around', () => {
    expect(settingsTabKeyTarget('ArrowRight', 0, 4, false)).toBe(1)
    expect(settingsTabKeyTarget('ArrowLeft', 0, 4, false)).toBe(3)
    expect(settingsTabKeyTarget('ArrowLeft', 0, 4, true)).toBe(1)
    expect(settingsTabKeyTarget('ArrowRight', 3, 4, true)).toBe(2)
    expect(settingsTabKeyTarget('ArrowRight', 3, 4, false)).toBe(0)
  })

  it('jumps to the ends and ignores other keys', () => {
    expect(settingsTabKeyTarget('Home', 2, 4, false)).toBe(0)
    expect(settingsTabKeyTarget('End', 0, 4, true)).toBe(3)
    expect(settingsTabKeyTarget('Enter', 1, 4, false)).toBeUndefined()
  })
})

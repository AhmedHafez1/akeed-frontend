'use client'

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import {
  settingsTabKeyTarget,
  type SettingsTabId,
} from '@/features/settings/domain/settingsTabs'
import styles from './SettingsEmbeddedPage.module.css'

const tabDomId = (tab: SettingsTabId) => `settings-tab-${tab}`
const panelDomId = (tab: SettingsTabId) => `settings-panel-${tab}`

interface EmbeddedSettingsTabsProps {
  label: string
  tabs: readonly SettingsTabId[]
  active: SettingsTabId
  /** Each tab's visible name, which is also its accessible name. */
  names: Record<SettingsTabId, string>
  onSelect: (tab: SettingsTabId) => void
  children: ReactNode
}

/**
 * The Settings underline tabs in Shopify Admin. Every tab stays in one strip
 * that scrolls sideways when it does not fit, at any width, instead of
 * folding the last tabs into a menu. Roving focus; the arrow keys follow the
 * reading direction.
 */
export function EmbeddedSettingsTabs({
  label,
  tabs,
  active,
  names,
  onSelect,
  children,
}: EmbeddedSettingsTabsProps) {
  const selectedTab = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    selectedTab.current?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
    })
  }, [active])
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    )
    const focused = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const index = focused >= 0 ? focused : tabs.indexOf(active)
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    const next = settingsTabKeyTarget(event.key, index, tabs.length, rtl)
    if (next === undefined) return
    event.preventDefault()
    onSelect(tabs[next])
    buttons[next]?.focus()
  }

  return (
    <div className={styles.tabs}>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className={styles.list}
      >
        {tabs.map((tab) => {
          const selected = tab === active
          return (
            <button
              key={tab}
              ref={selected ? selectedTab : undefined}
              id={tabDomId(tab)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelDomId(tab)}
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelect(tab)}
              className={styles.tab}
            >
              {names[tab]}
            </button>
          )
        })}
      </div>
      <div
        role="tabpanel"
        id={panelDomId(active)}
        aria-labelledby={tabDomId(active)}
        tabIndex={-1}
        className={styles.panel}
      >
        {children}
      </div>
    </div>
  )
}

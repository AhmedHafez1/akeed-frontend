'use client'

/* eslint-disable @next/next/no-img-element -- the merchant's own upload, served from storage */

import { useId, useState } from 'react'
import { Switch } from '@/shared/ui'
import type { AdminStoreLogoHeader } from './admin.model'
import { setAdminStoreLogoHeader, type AdminApiError } from './adminApi'
import { AdminErrorPanel } from './AdminErrorPanel'
import { formatDateTime } from './AdminStoreUi'
import { toAdminApiError } from './useStandaloneBillingAccount'

/**
 * The store's logo, its banner and the staff switch (on by default) that
 * sends the banner as the image header.
 */
export function StoreLogoHeaderCard({
  integrationId,
  initial,
}: {
  integrationId: string
  initial: AdminStoreLogoHeader
}) {
  const descriptionId = useId()
  const [state, setState] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<AdminApiError | null>(null)

  const toggle = async (enabled: boolean) => {
    setSaving(true)
    setError(null)
    try {
      const response = await setAdminStoreLogoHeader(integrationId, enabled)
      setState(response.logo_header)
    } catch (cause) {
      console.error('[Admin] Logo header switch failed', cause)
      setError(toAdminApiError(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="border-border bg-card rounded-2xl border p-5 shadow-xs">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-foreground flex items-center gap-2 text-sm font-semibold">
            Logo header
          </h2>
          <p id={descriptionId} className="text-muted-foreground mt-1 text-xs">
            On for every store by default. While on, messages whose template has
            an active, approved image twin carry the store&apos;s banner. Switch
            it off to send text only and hide the logo card in Settings.
          </p>
        </div>
        <Switch
          checked={state.enabled}
          disabled={saving}
          label="Send the store's banner as the message image header"
          describedBy={descriptionId}
          onChange={(enabled) => void toggle(enabled)}
        />
      </div>

      {error && (
        <div className="mt-3">
          <AdminErrorPanel
            compact
            message={error.message}
            requestId={error.requestId}
            onRetry={() => void toggle(!state.enabled)}
          />
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-[96px_minmax(0,1fr)]">
        <div className="border-border bg-muted flex size-24 items-center justify-center overflow-hidden rounded-xl border">
          {state.logo_url ? (
            <img
              src={state.logo_url}
              alt="Store logo"
              className="max-h-full max-w-full object-contain p-2"
            />
          ) : (
            <span className="text-muted-foreground text-xs">No logo</span>
          )}
        </div>
        <div className="min-w-0 space-y-2">
          {state.banner_url ? (
            <img
              src={state.banner_url}
              alt="Message banner"
              className="border-border aspect-[1200/628] w-full max-w-sm rounded-lg border object-cover"
            />
          ) : (
            <p className="text-muted-foreground text-xs">
              No banner yet. One is built when the merchant uploads a logo.
            </p>
          )}
          {state.updated_at && (
            <p className="text-muted-foreground text-xs">
              Logo saved {formatDateTime(state.updated_at)}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

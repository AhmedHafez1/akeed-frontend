'use client'

import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  Activity,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CreditCard,
  Filter,
  HeartPulse,
  Loader2,
  Search,
  Store as StoreIcon,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { Button, Input, Skeleton } from '@/shared/ui'
import { cn } from '@/shared/lib/utils'
import { useLocaleInfo } from '@/shared/hooks/useLocaleInfo'
import type { AdminStore, AdminStoresResponse } from './admin.model'
import { AdminApiError, getAdminStores } from './adminApi'
import { AdminErrorPanel } from './AdminErrorPanel'
import {
  BillingCell,
  WhatsappCell,
  formatDate,
  formatDateTime,
  formatOpened,
  formatNextCharge,
  HealthBadge,
  isInstalledPlatform,
  LifecycleBadge,
  PlanCell,
  PlatformBadge,
  platformLabel,
  StoreContact,
  storeSubtitle,
  CustomerCountryMarker,
  customerCountriesLabel,
  titleCase,
} from './AdminStoreUi'
import {
  AdminEmptyState,
  AdminMetricCard,
  AdminPageHeader,
  AdminSelect,
} from './AdminUi'
import { SignalCallout, SignalSummary } from './AdminSignalUi'
import { signalLabel, signalOptions } from './adminSignals'
import { StoreDeleteAction } from './StoreDeleteAction'

const lifecycleOptions = [
  { value: '', label: 'All lifecycle stages' },
  { value: 'installed', label: 'Installed' },
  { value: 'onboarding', label: 'Onboarding' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'uninstalled', label: 'Uninstalled' },
]

const healthOptions = [
  { value: '', label: 'All health states' },
  { value: 'healthy', label: 'Healthy' },
  { value: 'attention_required', label: 'Attention required' },
  { value: 'critical', label: 'Critical' },
]

const platformOptions = [
  { value: '', label: 'All platforms' },
  { value: 'shopify', label: 'Shopify' },
  { value: 'standalone', label: 'Standalone' },
  { value: 'easyorders', label: 'EasyOrders' },
  { value: 'woocommerce', label: 'WooCommerce' },
]

const planOptions = [
  { value: '', label: 'All plans' },
  { value: 'starter', label: 'Starter' },
  { value: 'basic', label: 'Basic' },
  { value: 'pro', label: 'Pro' },
  { value: 'business', label: 'Business' },
]

const sortOptions = [
  { value: 'installed_at', label: 'Installed date' },
  { value: 'store_name', label: 'Store name' },
  { value: 'last_activity', label: 'Last activity' },
  { value: 'last_opened', label: 'Last opened' },
  { value: 'usage_percent', label: 'Usage' },
  { value: 'next_charge', label: 'Next charge' },
  { value: 'activation_date', label: 'Activation date' },
  { value: 'health', label: 'Health' },
]

const filterLabels: Record<string, string> = {
  search: 'Search',
  platform: 'Platform',
  lifecycle_status: 'Lifecycle',
  health_status: 'Health',
  signal: 'Signal',
  plan: 'Plan',
  paying: 'Paying',
  onboarding_status: 'Onboarding',
  country: 'Country',
  customer_country: 'Customer country',
  installed_from: 'Installed from',
  installed_to: 'Installed to',
  last_activity_from: 'Active from',
  last_activity_to: 'Active to',
}

const filterKeys = Object.keys(filterLabels)
const advancedKeys = [
  'onboarding_status',
  'country',
  'customer_country',
  'installed_from',
  'installed_to',
  'last_activity_from',
  'last_activity_to',
] as const

type AdvancedKey = (typeof advancedKeys)[number]
type AdvancedFilters = Record<AdvancedKey, string>

function advancedFromParams(params: URLSearchParams): AdvancedFilters {
  return {
    onboarding_status: params.get('onboarding_status') ?? '',
    country: params.get('country') ?? '',
    customer_country: params.get('customer_country') ?? '',
    installed_from: params.get('installed_from') ?? '',
    installed_to: params.get('installed_to') ?? '',
    last_activity_from: params.get('last_activity_from') ?? '',
    last_activity_to: params.get('last_activity_to') ?? '',
  }
}

function StoresSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-28 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-36 rounded-2xl" />
      <Skeleton className="h-[440px] rounded-2xl" />
    </div>
  )
}

export function StoresAdminPage() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const queryString = searchParams.toString()
  const requestSequence = useRef(0)
  const activeQuery = useRef(queryString)
  activeQuery.current = queryString
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const [response, setResponse] = useState<AdminStoresResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<AdminApiError | null>(null)
  const [paginationError, setPaginationError] = useState<AdminApiError | null>(
    null
  )
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [advanced, setAdvanced] = useState(() =>
    advancedFromParams(new URLSearchParams(queryString))
  )

  const replaceParams = useCallback(
    (params: URLSearchParams) => {
      const next = params.toString()
      router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false })
    },
    [pathname, router]
  )

  const load = useCallback(async () => {
    const sequence = ++requestSequence.current
    setLoading(true)
    setError(null)
    setPaginationError(null)
    try {
      const nextResponse = await getAdminStores(queryString)
      if (sequence === requestSequence.current) setResponse(nextResponse)
    } catch (nextError) {
      if (sequence !== requestSequence.current) return
      setError(
        nextError instanceof AdminApiError
          ? nextError
          : new AdminApiError('Unexpected admin API error.', 500, null)
      )
    } finally {
      if (sequence === requestSequence.current) setLoading(false)
    }
  }, [queryString])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const params = new URLSearchParams(queryString)
    setSearch(params.get('search') ?? '')
    setAdvanced(advancedFromParams(params))
  }, [queryString])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams(queryString)
      if (search.trim()) params.set('search', search.trim())
      else params.delete('search')
      params.delete('cursor')
      if (params.toString() !== queryString) replaceParams(params)
    }, 300)
    return () => window.clearTimeout(timeout)
  }, [queryString, replaceParams, search])

  const setFilter = (name: string, value: string) => {
    const params = new URLSearchParams(queryString)
    if (value) params.set(name, value)
    else params.delete(name)
    params.delete('cursor')
    replaceParams(params)
  }

  const toggleFilter = (name: string, value: string) => {
    setFilter(name, searchParams.get(name) === value ? '' : value)
  }

  const applyAdvanced = () => {
    const params = new URLSearchParams(queryString)
    advancedKeys.forEach((key) => {
      const value = advanced[key].trim()
      if (value) params.set(key, value)
      else params.delete(key)
    })
    params.delete('cursor')
    replaceParams(params)
    setAdvancedOpen(false)
  }

  const cancelAdvanced = () => {
    setAdvanced(advancedFromParams(new URLSearchParams(queryString)))
    setAdvancedOpen(false)
  }

  const clearFilters = () => {
    const params = new URLSearchParams(queryString)
    filterKeys.forEach((key) => params.delete(key))
    params.delete('cursor')
    setSearch('')
    setAdvanced(advancedFromParams(new URLSearchParams()))
    replaceParams(params)
  }

  const removeFilter = (name: string) => {
    const params = new URLSearchParams(queryString)
    params.delete(name)
    params.delete('cursor')
    if (name === 'search') setSearch('')
    replaceParams(params)
  }

  const loadMore = async () => {
    if (!response?.next_cursor) return
    const requestedQuery = queryString
    setLoadingMore(true)
    setPaginationError(null)
    try {
      const params = new URLSearchParams(queryString)
      params.set('cursor', response.next_cursor)
      const next = await getAdminStores(params.toString())
      if (activeQuery.current !== requestedQuery) return
      setResponse({
        ...next,
        summary: response.summary,
        data: [...response.data, ...next.data],
      })
    } catch (nextError) {
      setPaginationError(
        nextError instanceof AdminApiError
          ? nextError
          : new AdminApiError('Unable to load more stores.', 500, null)
      )
    } finally {
      setLoadingMore(false)
    }
  }

  const activeFilters = filterKeys.flatMap((key) => {
    const value = searchParams.get(key)
    return value ? [{ key, label: filterLabels[key], value }] : []
  })
  const advancedCount = advancedKeys.filter((key) =>
    searchParams.has(key)
  ).length
  const sort = searchParams.get('sort') ?? 'installed_at'
  const direction = searchParams.get('direction') ?? 'desc'

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Store operations"
        title="Stores overview"
        description="Monitor installation, activation, usage, and operational health from one workspace."
        evaluatedAt={response?.evaluated_at}
      />

      {loading && !response ? (
        <StoresSkeleton />
      ) : error && !response ? (
        <AdminErrorPanel
          message={error.message}
          requestId={error.requestId}
          onRetry={() => void load()}
        />
      ) : response ? (
        <>
          <section aria-labelledby="store-metrics-heading">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2
                  id="store-metrics-heading"
                  className="text-foreground text-sm font-semibold"
                >
                  Operational summary
                </h2>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  Select a status card to filter the store list.
                </p>
              </div>
              {loading && (
                <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <Loader2 className="size-3.5 animate-spin" /> Updating
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 xl:grid-cols-9">
              <AdminMetricCard
                label="Currently installed"
                value={response.summary.currently_installed ?? 0}
                detail="All installed stores"
                icon={StoreIcon}
                tone="blue"
              />
              <AdminMetricCard
                label="Onboarding"
                value={response.summary.onboarding ?? 0}
                icon={Activity}
                tone="blue"
                active={searchParams.get('lifecycle_status') === 'onboarding'}
                onClick={() => toggleFilter('lifecycle_status', 'onboarding')}
              />
              <AdminMetricCard
                label="Activated"
                value={response.summary.activated ?? 0}
                icon={CheckCircle2}
                tone="emerald"
                active={searchParams.get('lifecycle_status') === 'active'}
                onClick={() => toggleFilter('lifecycle_status', 'active')}
              />
              <AdminMetricCard
                label="Inactive"
                value={response.summary.inactive ?? 0}
                icon={CircleAlert}
                tone="amber"
                active={searchParams.get('lifecycle_status') === 'inactive'}
                onClick={() => toggleFilter('lifecycle_status', 'inactive')}
              />
              <AdminMetricCard
                label="Uninstalled"
                value={response.summary.uninstalled ?? 0}
                icon={StoreIcon}
                active={searchParams.get('lifecycle_status') === 'uninstalled'}
                onClick={() => toggleFilter('lifecycle_status', 'uninstalled')}
              />
              <AdminMetricCard
                label="Paying"
                value={response.summary.paying ?? 0}
                detail="Basic, Pro, Business"
                icon={CreditCard}
                tone="emerald"
                active={searchParams.get('paying') === 'true'}
                onClick={() => toggleFilter('paying', 'true')}
              />
              <AdminMetricCard
                label="Healthy"
                value={response.summary.healthy ?? 0}
                icon={HeartPulse}
                tone="emerald"
                active={searchParams.get('health_status') === 'healthy'}
                onClick={() => toggleFilter('health_status', 'healthy')}
              />
              <AdminMetricCard
                label="Needs attention"
                value={response.summary.attention_required ?? 0}
                icon={CircleAlert}
                tone="amber"
                active={
                  searchParams.get('health_status') === 'attention_required'
                }
                onClick={() =>
                  toggleFilter('health_status', 'attention_required')
                }
              />
              <AdminMetricCard
                label="Critical"
                value={response.summary.critical ?? 0}
                icon={CircleAlert}
                tone="red"
                active={searchParams.get('health_status') === 'critical'}
                onClick={() => toggleFilter('health_status', 'critical')}
              />
            </div>
          </section>

          <section className="border-border bg-card rounded-2xl border shadow-xs">
            <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-[minmax(240px,1.6fr)_repeat(5,minmax(130px,1fr))_minmax(150px,1fr)_auto_auto]">
              <label className="relative block">
                <span className="sr-only">Search stores</span>
                <Search className="text-muted-foreground/70 absolute top-3 left-3 size-4" />
                <Input
                  className="focus:bg-card h-10 rounded-lg border pl-9 text-sm"
                  placeholder="Search store, domain, or organization"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              <AdminSelect
                label="Platform"
                hideLabel
                value={searchParams.get('platform') ?? ''}
                onChange={(event) => setFilter('platform', event.target.value)}
                options={platformOptions}
              />
              <AdminSelect
                label="Lifecycle"
                hideLabel
                value={searchParams.get('lifecycle_status') ?? ''}
                onChange={(event) =>
                  setFilter('lifecycle_status', event.target.value)
                }
                options={lifecycleOptions}
              />
              <AdminSelect
                label="Health"
                hideLabel
                value={searchParams.get('health_status') ?? ''}
                onChange={(event) =>
                  setFilter('health_status', event.target.value)
                }
                options={healthOptions}
              />
              <AdminSelect
                label="Signal"
                hideLabel
                value={searchParams.get('signal') ?? ''}
                onChange={(event) => setFilter('signal', event.target.value)}
                options={signalOptions}
              />
              <AdminSelect
                label="Plan"
                hideLabel
                value={searchParams.get('plan') ?? ''}
                onChange={(event) => setFilter('plan', event.target.value)}
                options={planOptions}
              />
              <AdminSelect
                label="Sort stores"
                hideLabel
                value={sort}
                onChange={(event) => setFilter('sort', event.target.value)}
                options={sortOptions}
              />
              <Button
                variant="outline"
                className="h-10 px-3"
                onClick={() =>
                  setFilter('direction', direction === 'asc' ? 'desc' : 'asc')
                }
                aria-label={`Sort ${direction === 'asc' ? 'descending' : 'ascending'}`}
              >
                {direction === 'asc' ? <ArrowUp /> : <ArrowDown />}
                <span className="xl:sr-only">
                  {direction === 'asc' ? 'Ascending' : 'Descending'}
                </span>
              </Button>
              <Button
                variant="outline"
                className={cn(
                  'h-10 px-3',
                  (advancedOpen || advancedCount > 0) &&
                    'border-primary-border bg-primary-subtle text-primary-subtle-foreground'
                )}
                onClick={() => setAdvancedOpen((value) => !value)}
                aria-expanded={advancedOpen}
                aria-controls="advanced-store-filters"
              >
                <Filter />
                Advanced
                {advancedCount > 0 && (
                  <span className="bg-primary text-primary-foreground grid size-5 place-items-center rounded-full text-[11px]">
                    {advancedCount}
                  </span>
                )}
              </Button>
            </div>

            {advancedOpen && (
              <div
                id="advanced-store-filters"
                className="border-border bg-muted/40 border-t p-4"
              >
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                  <AdminSelect
                    label="Onboarding"
                    value={advanced.onboarding_status}
                    onChange={(event) =>
                      setAdvanced((current) => ({
                        ...current,
                        onboarding_status: event.target.value,
                      }))
                    }
                    options={[
                      { value: '', label: 'All onboarding states' },
                      { value: 'pending', label: 'Pending' },
                      { value: 'completed', label: 'Completed' },
                    ]}
                  />
                  <label className="text-foreground/70 block text-xs font-medium">
                    Country
                    <Input
                      className="focus:bg-card mt-1.5 h-10 rounded-lg border text-sm uppercase"
                      placeholder="e.g. EG"
                      maxLength={2}
                      value={advanced.country}
                      onChange={(event) =>
                        setAdvanced((current) => ({
                          ...current,
                          country: event.target.value.toUpperCase(),
                        }))
                      }
                    />
                  </label>
                  <label className="text-foreground/70 block text-xs font-medium">
                    Customer country
                    <Input
                      className="focus:bg-card mt-1.5 h-10 rounded-lg border text-sm uppercase"
                      placeholder="e.g. GT"
                      maxLength={2}
                      value={advanced.customer_country}
                      onChange={(event) =>
                        setAdvanced((current) => ({
                          ...current,
                          customer_country: event.target.value.toUpperCase(),
                        }))
                      }
                    />
                  </label>
                  <AdvancedDate
                    label="Installed from"
                    value={advanced.installed_from}
                    onChange={(value) =>
                      setAdvanced((current) => ({
                        ...current,
                        installed_from: value,
                      }))
                    }
                  />
                  <AdvancedDate
                    label="Installed to"
                    value={advanced.installed_to}
                    onChange={(value) =>
                      setAdvanced((current) => ({
                        ...current,
                        installed_to: value,
                      }))
                    }
                  />
                  <AdvancedDate
                    label="Last activity from"
                    value={advanced.last_activity_from}
                    onChange={(value) =>
                      setAdvanced((current) => ({
                        ...current,
                        last_activity_from: value,
                      }))
                    }
                  />
                  <AdvancedDate
                    label="Last activity to"
                    value={advanced.last_activity_to}
                    onChange={(value) =>
                      setAdvanced((current) => ({
                        ...current,
                        last_activity_to: value,
                      }))
                    }
                  />
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  <Button variant="ghost" onClick={cancelAdvanced}>
                    Cancel
                  </Button>
                  <Button onClick={applyAdvanced}>Apply filters</Button>
                </div>
              </div>
            )}

            {activeFilters.length > 0 && (
              <div className="border-border flex flex-wrap items-center gap-2 border-t px-4 py-3">
                <span className="text-muted-foreground text-xs font-medium">
                  Active filters
                </span>
                {activeFilters.map((filter) => (
                  <button
                    key={filter.key}
                    type="button"
                    className="border-border bg-muted/50 text-foreground/80 hover:border-input hover:bg-muted focus-visible:ring-ring inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs focus-visible:ring-2 focus-visible:outline-none"
                    onClick={() => removeFilter(filter.key)}
                    aria-label={`Remove ${filter.label} filter`}
                  >
                    <span className="font-medium">{filter.label}:</span>
                    {filter.key === 'paying'
                      ? 'Paid plans'
                      : filter.key === 'platform'
                        ? platformLabel(filter.value)
                        : filter.key === 'signal'
                          ? signalLabel(filter.value)
                          : titleCase(filter.value)}
                    <X className="size-3" aria-hidden="true" />
                  </button>
                ))}
                <button
                  type="button"
                  className="text-primary hover:text-primary-hover focus-visible:ring-ring ml-auto text-xs font-medium hover:underline focus-visible:ring-2 focus-visible:outline-none"
                  onClick={clearFilters}
                >
                  Clear all
                </button>
              </div>
            )}
          </section>

          {error && response && (
            <AdminErrorPanel
              compact
              message={error.message}
              requestId={error.requestId}
              onRetry={() => void load()}
            />
          )}

          {response.data.length === 0 ? (
            <AdminEmptyState
              icon={StoreIcon}
              title={
                activeFilters.length > 0
                  ? 'No stores match these filters'
                  : 'No stores yet'
              }
              description={
                activeFilters.length > 0
                  ? 'Adjust or clear the filters to broaden the results.'
                  : 'Stores will appear here once they connect.'
              }
              action={
                activeFilters.length > 0 ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <StoresResults
              stores={response.data}
              sort={sort}
              direction={direction}
              onDeleted={() => void load()}
              onSort={(nextSort) => {
                if (sort === nextSort)
                  setFilter('direction', direction === 'asc' ? 'desc' : 'asc')
                else {
                  const params = new URLSearchParams(queryString)
                  params.set('sort', nextSort)
                  params.set('direction', 'desc')
                  params.delete('cursor')
                  replaceParams(params)
                }
              }}
            />
          )}

          <div className="border-border flex flex-col items-center gap-3 border-t pt-4 sm:flex-row sm:justify-between">
            <p className="text-muted-foreground text-xs">
              {response.data.length.toLocaleString('en')} stores loaded
              {response.next_cursor ? ' · More available' : ' · End of results'}
            </p>
            {response.next_cursor && (
              <Button
                variant="outline"
                disabled={loadingMore}
                onClick={() => void loadMore()}
              >
                {loadingMore && <Loader2 className="animate-spin" />}
                {loadingMore ? 'Loading stores…' : 'Load more stores'}
              </Button>
            )}
          </div>
          {paginationError && (
            <AdminErrorPanel
              compact
              message={paginationError.message}
              requestId={paginationError.requestId}
              onRetry={() => void loadMore()}
            />
          )}
        </>
      ) : null}
    </div>
  )
}

function AdvancedDate({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="text-foreground/70 block text-xs font-medium">
      {label}
      <Input
        className="focus:bg-card mt-1.5 h-10 rounded-lg border text-sm"
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

interface StoresResultsProps {
  stores: AdminStore[]
  sort: string
  direction: string
  onSort: (sort: string) => void
  onDeleted: () => void
}

function StoresResults({
  stores,
  sort,
  direction,
  onSort,
  onDeleted,
}: StoresResultsProps) {
  const { locale } = useLocaleInfo()
  const searchParams = useSearchParams()
  const listQuery = searchParams.toString()
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const storeHref = (store: AdminStore) =>
    `/${locale}/admin/stores/${store.integration_id}${listQuery ? `?from=${encodeURIComponent(listQuery)}` : ''}`

  const toggle = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <section aria-label="Store results">
      <div className="border-border bg-card hidden overflow-hidden rounded-2xl border shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="bg-card w-full min-w-[1600px] text-left text-sm">
            <thead className="border-border bg-muted/40 text-muted-foreground border-b text-xs font-semibold tracking-wide uppercase">
              <tr>
                <SortableHeader
                  label="Store"
                  sortKey="store_name"
                  activeSort={sort}
                  direction={direction}
                  onSort={onSort}
                />
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Lifecycle</th>
                <SortableHeader
                  label="Installed"
                  sortKey="installed_at"
                  activeSort={sort}
                  direction={direction}
                  onSort={onSort}
                />
                <th className="px-4 py-3">Plan</th>
                <SortableHeader
                  label="Usage"
                  sortKey="usage_percent"
                  activeSort={sort}
                  direction={direction}
                  onSort={onSort}
                />
                <SortableHeader
                  label="Next charge"
                  sortKey="next_charge"
                  activeSort={sort}
                  direction={direction}
                  onSort={onSort}
                />
                <th className="px-4 py-3">WhatsApp</th>
                <SortableHeader
                  label="Last activity"
                  sortKey="last_activity"
                  activeSort={sort}
                  direction={direction}
                  onSort={onSort}
                />
                <SortableHeader
                  label="Opened"
                  sortKey="last_opened"
                  activeSort={sort}
                  direction={direction}
                  onSort={onSort}
                />
                <SortableHeader
                  label="Health"
                  sortKey="health"
                  activeSort={sort}
                  direction={direction}
                  onSort={onSort}
                />
                <th className="w-14 px-3 py-3">
                  <span className="sr-only">Details</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {stores.map((store) => {
                const isExpanded = expanded.has(store.integration_id)
                const detailId = `store-details-${store.integration_id}`
                return (
                  <Fragment key={store.integration_id}>
                    <tr
                      className={cn(
                        'hover:bg-muted/40 align-middle transition-colors',
                        isExpanded && 'bg-muted/40'
                      )}
                    >
                      <td className="max-w-72 px-4 py-4">
                        <div className="flex min-w-0 items-center gap-2">
                          <Link
                            href={storeHref(store)}
                            className="text-foreground hover:text-primary focus-visible:ring-ring truncate rounded font-semibold hover:underline focus-visible:ring-2 focus-visible:outline-none"
                          >
                            {store.store_name}
                          </Link>
                          <PlatformBadge platform={store.platform} />
                        </div>
                        <div className="mt-1 flex min-w-0 items-center gap-2">
                          <p className="text-muted-foreground truncate text-xs">
                            {storeSubtitle(store)}
                          </p>
                          <CustomerCountryMarker store={store} />
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <StoreContact store={store} />
                      </td>
                      <td className="px-4 py-4">
                        <LifecycleBadge status={store.lifecycle_status} />
                      </td>
                      <td className="text-foreground/70 px-4 py-4 text-xs whitespace-nowrap">
                        {formatDate(store.installed_at)}
                      </td>
                      <td className="px-4 py-4">
                        <PlanCell store={store} />
                      </td>
                      <td className="min-w-40 px-4 py-4">
                        <BillingCell store={store} />
                      </td>
                      <td className="text-foreground/70 px-4 py-4 text-xs whitespace-nowrap">
                        {formatNextCharge(store.next_charge_at)}
                      </td>
                      <td className="px-4 py-4">
                        <WhatsappCell whatsapp={store.whatsapp} />
                      </td>
                      <td className="text-foreground/70 px-4 py-4 text-xs whitespace-nowrap">
                        {formatDateTime(store.last_activity_at)}
                      </td>
                      <td className="text-foreground/70 px-4 py-4 text-xs whitespace-nowrap">
                        {formatOpened(store)}
                      </td>
                      <td className="px-4 py-4">
                        <HealthBadge status={store.health.status} />
                        <SignalSummary store={store} />
                      </td>
                      <td className="px-3 py-4 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          onClick={() => toggle(store.integration_id)}
                          aria-expanded={isExpanded}
                          aria-controls={detailId}
                          aria-label={`${isExpanded ? 'Hide' : 'Show'} details for ${store.store_name}`}
                        >
                          <ChevronRight
                            className={cn(
                              'transition-transform',
                              isExpanded && 'rotate-90'
                            )}
                          />
                        </Button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr id={detailId}>
                        <td colSpan={12} className="bg-muted/50 px-5 py-5">
                          <StoreDetails
                            store={store}
                            href={storeHref(store)}
                            onDeleted={onDeleted}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-3 md:hidden">
        {stores.map((store) => {
          const isExpanded = expanded.has(store.integration_id)
          const detailId = `mobile-store-details-${store.integration_id}`
          return (
            <article
              key={store.integration_id}
              className="border-border bg-card rounded-2xl border p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-foreground truncate font-semibold">
                    <Link
                      href={storeHref(store)}
                      className="hover:text-primary focus-visible:ring-ring rounded hover:underline focus-visible:ring-2 focus-visible:outline-none"
                    >
                      {store.store_name}
                    </Link>
                  </h3>
                  <div className="mt-1 flex min-w-0 items-center gap-2">
                    <PlatformBadge platform={store.platform} />
                    <p className="text-muted-foreground truncate text-xs">
                      {storeSubtitle(store)}
                    </p>
                    <CustomerCountryMarker store={store} />
                  </div>
                </div>
                <HealthBadge status={store.health.status} />
              </div>
              <SignalCallout store={store} />
              <div className="mt-3 flex flex-wrap">
                <StoreContact store={store} />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-muted-foreground">Lifecycle</p>
                  <div className="mt-1.5">
                    <LifecycleBadge status={store.lifecycle_status} />
                  </div>
                </div>
                <div>
                  <p className="text-muted-foreground">Plan</p>
                  <div className="mt-1.5">
                    <PlanCell store={store} />
                  </div>
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground mb-1.5">
                    {store.billing.model === 'credits' ? 'Messages' : 'Usage'}
                  </p>
                  <BillingCell store={store} />
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground">Next charge</p>
                  <p className="text-foreground mt-1 font-medium">
                    {formatNextCharge(store.next_charge_at)}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground mb-1.5">WhatsApp</p>
                  <WhatsappCell whatsapp={store.whatsapp} />
                </div>
                <div>
                  <p className="text-muted-foreground">
                    {isInstalledPlatform(store.platform)
                      ? 'Installed'
                      : 'Created'}
                  </p>
                  <p className="text-foreground mt-1 font-medium">
                    {formatDate(store.installed_at)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Last activity</p>
                  <p className="text-foreground mt-1 font-medium">
                    {formatDate(store.last_activity_at)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Opened</p>
                  <p className="text-foreground mt-1 font-medium">
                    {formatOpened(store)}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                className="border-border mt-3 h-9 w-full justify-between border-t px-1 pt-3"
                onClick={() => toggle(store.integration_id)}
                aria-expanded={isExpanded}
                aria-controls={detailId}
              >
                {isExpanded
                  ? 'Hide operational details'
                  : 'View operational details'}
                <ChevronDown
                  className={cn(
                    'transition-transform',
                    isExpanded && 'rotate-180'
                  )}
                />
              </Button>
              {isExpanded && (
                <div id={detailId} className="border-border mt-4 border-t pt-4">
                  <StoreDetails
                    store={store}
                    href={storeHref(store)}
                    onDeleted={onDeleted}
                  />
                </div>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}

function SortableHeader({
  label,
  sortKey,
  activeSort,
  direction,
  onSort,
}: {
  label: string
  sortKey: string
  activeSort: string
  direction: string
  onSort: (sort: string) => void
}) {
  const active = activeSort === sortKey
  return (
    <th
      className="px-4 py-3"
      aria-sort={
        active ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'
      }
    >
      <button
        type="button"
        className="focus-visible:ring-ring inline-flex items-center gap-1 rounded focus-visible:ring-2 focus-visible:outline-none"
        onClick={() => onSort(sortKey)}
      >
        {label}
        {active ? (
          direction === 'asc' ? (
            <ArrowUp className="text-primary size-3.5" />
          ) : (
            <ArrowDown className="text-primary size-3.5" />
          )
        ) : (
          <ArrowDown className="size-3.5 opacity-30" />
        )}
      </button>
    </th>
  )
}

function StoreDetails({
  store,
  href,
  onDeleted,
}: {
  store: AdminStore
  href: string
  onDeleted: () => void
}) {
  const details = [
    ['Platform', platformLabel(store.platform)],
    ['Country', store.country_code ?? 'Unknown'],
    ['Customer countries', customerCountriesLabel(store) ?? 'Unknown'],
    ['Timezone', store.timezone ?? 'Unknown'],
    ['Onboarding', titleCase(store.onboarding_status)],
    store.billing.model === 'credits'
      ? ['Credit account', titleCase(store.billing.account_status)]
      : ['Subscription', titleCase(store.billing.subscription_status)],
    ['Automation', store.auto_confirmation_enabled ? 'Enabled' : 'Disabled'],
    ['Test message', titleCase(store.test_message_status)],
    ['First eligible COD', formatDateTime(store.first_eligible_real_order_at)],
    ['Activated', formatDateTime(store.activated_at)],
    [
      'Health signals',
      store.health.signal_count > 0
        ? `${store.health.signal_count} · ${signalLabel(store.health.top_signal ?? '')}`
        : 'No active signals',
    ],
    [
      'Data quality',
      store.data_quality.length > 0
        ? store.data_quality.map(titleCase).join(', ')
        : 'No quality warnings',
    ],
  ]

  return (
    <div className="space-y-4">
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        {details.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-muted-foreground text-xs font-medium">
              {label}
            </dt>
            <dd className="text-foreground mt-1 text-sm font-medium break-words">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap justify-end gap-2">
        {store.can_delete && (
          <StoreDeleteAction
            integrationId={store.integration_id}
            storeName={store.store_name}
            onDeleted={onDeleted}
          />
        )}
        <Button asChild variant="outline" size="sm">
          <Link href={href}>
            View store details
            <ChevronRight className="rtl:rotate-180" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  )
}

/**
 * The one namespace every screen reads server state from.
 *
 * Keys are hierarchical so a prefix addresses a whole family: invalidating
 * `verifications.all` reaches every list, every stats range and the page
 * context at once. Features never build a key by hand — if two screens show
 * the same data they must meet here, or an invalidation will miss one of them.
 */
export const queryKeys = {
  verifications: {
    all: ['verifications'] as const,
    messageSummary: ['verifications', 'message-summary'] as const,
    messageHistory: (verificationId: string) =>
      ['customer-messages', verificationId] as const,
    lists: () => [...queryKeys.verifications.all, 'list'] as const,
    list: (filters: {
      messages?: 'unread' | 'any'
      status: string
      dateRange: string
      importBatchId?: string
      search?: string
      cursor?: string | null
      /** A Needs action reason the server filters on before paging. */
      reason?: string
      /** A growing list (infinite query), not a single page. */
      infinite?: boolean
    }) => [...queryKeys.verifications.lists(), filters] as const,
    stats: (dateRange: string) =>
      [...queryKeys.verifications.all, 'stats', dateRange] as const,
    overview: (dateRange: string, reason?: string) =>
      reason
        ? ([
            ...queryKeys.verifications.all,
            'overview',
            dateRange,
            reason,
          ] as const)
        : ([...queryKeys.verifications.all, 'overview', dateRange] as const),
    pageContext: () =>
      [...queryKeys.verifications.all, 'page-context'] as const,
    /** One order's deposit; refreshed with every verification change. */
    deposit: (verificationId: string) =>
      [...queryKeys.verifications.all, 'deposit', verificationId] as const,
  },
  billing: {
    usage: (timeZone: string) =>
      [...queryKeys.billing.all, 'usage', timeZone] as const,
    all: ['billing'] as const,
    summary: () => [...queryKeys.billing.all, 'summary'] as const,
    extraMessages: () => [...queryKeys.billing.all, 'extraMessages'] as const,
    /*
     * The page size is part of the key: a short page and the 100-row pages the
     * usage figures drain must not share a cache, or whichever mounted second
     * would re-page the other's entries.
     */
    ledger: (limit = 25) =>
      [...queryKeys.billing.all, 'ledger', limit] as const,
    purchases: (limit = 25) =>
      [...queryKeys.billing.all, 'purchases', limit] as const,
  },
  settings: {
    all: ['settings'] as const,
    detail: () => [...queryKeys.settings.all, 'detail'] as const,
    sourceHealth: () => [...queryKeys.settings.all, 'source-health'] as const,
    changeRequestReadiness: () =>
      [...queryKeys.settings.all, 'change-request-readiness'] as const,
    depositPreview: (draft: string, language: string) =>
      [...queryKeys.settings.all, 'deposit-preview', draft, language] as const,
  },
  integrationKeys: {
    all: ['integration-keys'] as const,
    list: () => [...queryKeys.integrationKeys.all, 'list'] as const,
  },
  outboundWebhooks: {
    all: ['outbound-webhooks'] as const,
    config: () => [...queryKeys.outboundWebhooks.all, 'config'] as const,
    deliveries: () =>
      [...queryKeys.outboundWebhooks.all, 'deliveries'] as const,
  },
  onboarding: {
    all: ['onboarding'] as const,
    state: () => [...queryKeys.onboarding.all, 'state'] as const,
    test: () => [...queryKeys.onboarding.all, 'test'] as const,
    /** Both languages' confirmation templates, for the setup preview. */
    templatePreviews: () =>
      [...queryKeys.onboarding.all, 'template-previews'] as const,
  },
  tips: {
    all: ['tips'] as const,
    /** The tips and updates this account should see, in one UI language. */
    cards: (locale: string) =>
      [...queryKeys.tips.all, 'cards', locale] as const,
  },
  reviewPrompt: {
    all: ['review-prompt'] as const,
    /** The App Store review request waiting for the merchant, or none. */
    state: () => [...queryKeys.reviewPrompt.all, 'state'] as const,
  },
  orders: {
    /**
     * What has been observed on the server for each just-created order.
     *
     * Deliberately outside `verifications`: each observation invalidates that
     * whole family, and must not cancel the very read that made it.
     */
    tracking: () => ['orders', 'tracking'] as const,
  },
  orderImports: {
    all: ['orderImports'] as const,
    list: () => [...queryKeys.orderImports.all, 'list'] as const,
    active: () => [...queryKeys.orderImports.all, 'active'] as const,
    detail: (batchId: string) =>
      [...queryKeys.orderImports.all, 'detail', batchId] as const,
    rows: (batchId: string, outcome: string) =>
      [...queryKeys.orderImports.all, 'rows', batchId, outcome] as const,
    startQuote: (batchId: string) =>
      [...queryKeys.orderImports.all, 'startQuote', batchId] as const,
  },
}

/**
 * Mutations other screens need to observe while they are in flight.
 *
 * Creating an order is read back by the dashboard through `useMutationState`,
 * which is how a pending row reaches the table without the order dialog and
 * the dashboard importing each other.
 */
export const mutationKeys = {
  createManualOrder: ['orders', 'create'] as const,
}

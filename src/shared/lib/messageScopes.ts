/**
 * Message groups that only some routes use. The root provider leaves them
 * out, so most pages do not carry them in their HTML; the routes that need a
 * group add it back with `ScopedIntlProvider`.
 *
 * `paths` are message keys (a namespace or a part of one) left out of the
 * root. `rootKeeps` are keys inside those paths that the root still sends,
 * because a component every page renders reads them.
 *
 * `src/messageScopes.test.ts` fails when a component under a route reads a
 * key its providers do not send.
 */
export const MESSAGE_SCOPES = {
  admin: {
    paths: [
      'adminCommon',
      'adminTemplates',
      'adminBillingObservability',
      'adminBilling',
      'adminBillingOps',
      'adminMessageTexts',
      'adminTips',
      'adminAnnouncements',
    ],
    rootKeeps: [],
  },
  imports: {
    paths: ['orderImport'],
    // The import button in the standalone top bar and the first-order card.
    rootKeeps: ['orderImport.entry'],
  },
  storeConnect: {
    paths: ['easyOrdersConnect', 'wooCommerceConnect', 'connectionLine'],
    rootKeeps: [],
  },
  whatsappConnect: {
    paths: ['whatsappConnect'],
    rootKeeps: [],
  },
  standaloneOnboarding: {
    paths: ['standaloneOnboarding'],
    // The onboarding shell is part of the standalone layout; the test-send
    // button is on the standalone dashboard.
    rootKeeps: [
      'standaloneOnboarding.shell',
      'standaloneOnboarding.flow',
      'standaloneOnboarding.phoneTest',
      'standaloneOnboarding.test',
    ],
  },
} as const satisfies Record<
  string,
  { paths: readonly string[]; rootKeeps: readonly string[] }
>

export type MessageScope = keyof typeof MESSAGE_SCOPES

export const MESSAGE_SCOPE_NAMES = Object.keys(MESSAGE_SCOPES) as MessageScope[]

type MessageTree = { [key: string]: string | MessageTree }

function readPath(tree: MessageTree, path: string): unknown {
  let node: unknown = tree
  for (const part of path.split('.')) {
    if (!node || typeof node !== 'object') return undefined
    node = (node as MessageTree)[part]
  }
  return node
}

function removePath(tree: MessageTree, path: string): MessageTree {
  const [head, ...rest] = path.split('.')
  if (!(head in tree)) return tree
  const copy = { ...tree }
  if (rest.length === 0) {
    delete copy[head]
    return copy
  }
  const child = copy[head]
  if (child && typeof child === 'object') {
    copy[head] = removePath(child, rest.join('.'))
  }
  return copy
}

function writePath(
  tree: MessageTree,
  path: string,
  value: MessageTree | string
): MessageTree {
  const [head, ...rest] = path.split('.')
  if (rest.length === 0) return { ...tree, [head]: value }
  const child = tree[head]
  return {
    ...tree,
    [head]: writePath(
      child && typeof child === 'object' ? child : {},
      rest.join('.'),
      value
    ),
  }
}

/**
 * The messages for a provider: everything except the scoped groups, plus
 * the groups named in `include`.
 */
export function pickMessages<T extends object>(
  messages: T,
  include: readonly MessageScope[] = []
): T {
  const source = messages as unknown as MessageTree
  let out = source
  for (const name of MESSAGE_SCOPE_NAMES) {
    if (include.includes(name)) continue
    const scope = MESSAGE_SCOPES[name]
    for (const path of scope.paths) out = removePath(out, path)
    for (const keep of scope.rootKeeps) {
      const value = readPath(source, keep)
      if (value !== undefined) {
        out = writePath(out, keep, value as MessageTree | string)
      }
    }
  }
  return out as unknown as T
}

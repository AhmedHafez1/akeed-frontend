// Builds the Cloudflare Worker (OpenNext) with the production public settings.
//
//   node scripts/build-worker.mjs
//
// Every NEXT_PUBLIC_ value below must be set in the environment. In GitHub
// Actions they come from the repository variables of the same names. The
// values are public: they end up in the browser bundle.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export const PUBLIC_BUILD_VARIABLES = [
  'NEXT_PUBLIC_API_URL',
  'NEXT_PUBLIC_APP_URL',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'NEXT_PUBLIC_SHOPIFY_API_KEY',
  'NEXT_PUBLIC_GOOGLE_AUTH_ENABLED',
  'NEXT_PUBLIC_EASYORDERS_CONNECT_ENABLED',
  'NEXT_PUBLIC_WOOCOMMERCE_CONNECT_ENABLED',
  'NEXT_PUBLIC_OWN_NUMBER_PRICING_ENABLED',
  'NEXT_PUBLIC_META_PIXEL_ID',
]

const missing = PUBLIC_BUILD_VARIABLES.filter((name) => !process.env[name])
if (missing.length > 0) {
  console.error(`Missing build variables: ${missing.join(', ')}`)
  process.exit(1)
}

const result = spawnSync(
  process.execPath,
  [
    path.join(
      root,
      'node_modules',
      '@opennextjs',
      'cloudflare',
      'dist',
      'cli',
      'index.js'
    ),
    'build',
    '--config',
    'wrangler.jsonc',
  ],
  {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=6144' },
  }
)
if (result.error) throw result.error
process.exit(result.status ?? 1)

# AGENTS.md — Akeed Frontend

Guidelines for AI coding agents operating in this repository.

## Shared workspace skills

For new features and implementation stories, automatically load the shared [feature-delivery skill](../.agents/skills/feature-delivery/SKILL.md) alongside the development skills. It defines compact handoffs, contract readiness and independent delivery evidence. Use its verification-by-impact guidance without reducing repository-required checks. Small fixes need no feature record.

Read the parent [AGENTS.md](../AGENTS.md) and [CLAUDE.md](../CLAUDE.md) for shared product context and constraints. Before frontend edits, load [frontend-dev](../.agents/skills/frontend-dev/SKILL.md); its maintained implementation is shared with Claude. Load the database, localization, or design skills from that parent guide when relevant. If this repository is checked out alone, report missing shared resources rather than inventing their contents.

Automatically load [frontend-design](../.agents/skills/frontend-design/SKILL.md) for new screens, visible UI components and material layout or interaction changes, even when not explicitly requested. Follow its shared UX review, Canvas mockup and owner approval workflow before production UI implementation, and compare the implementation with the approved design. Reuse existing approval within scope; small corrections within an approved design need no fresh approval.

Preserve CRLF and existing user edits. Format only touched files, with `--end-of-line crlf`; do not reformat hand-written Markdown docs. Inspect the current branch; commit only when requested and never on `main`.

## Build / Lint / Typecheck / Dev

```bash
npm run dev            # Start dev server on port 3001 (scripts/dev.mjs: 4 GB heap, then warms the entry routes)
npm run dev:clean      # Delete the Next.js dev caches when dev is slow or stuck (stop dev servers first; --all wipes .next)
npm run build          # Production build (Next.js)
npm run start          # Run production server on port 3001
npm run lint           # ESLint (flat config)
npx prettier --check --end-of-line crlf <files> # Check touched code
npx prettier --write --end-of-line crlf <files> # Format touched code only
npx tsc --noEmit       # Type-check without emitting
npm run typecheck      # Check the production app and the separate smoke app
npm run shopify:dev    # Shopify embedded app dev
```

### Help guides and production

The help guides in `content/docs/<locale>/*.md` are the source. `npm run docs:content` turns them into `src/features/docs/generated/docs-content.ts` (not committed), because the Cloudflare Worker has no file system. `npm install`, `npm run build` and `npm run dev` run it for you, and the dev server rebuilds it when a guide changes.

Production is the Cloudflare Worker `akeed-frontend-production` at `getakeed.com`. A push to `master` deploys it through `.github/workflows/deploy-production.yml`: checks, OpenNext build (`node scripts/build-worker.mjs`, which needs the ten `NEXT_PUBLIC_` build variables), upload, deploy, then `node scripts/check-live-site.mjs`; a failed check deploys the previous version again. Run the check against any address with `--base <url>`. Monitoring and manual rollback are in the workspace `production-monitoring` skill.

### Testing

Unit and component tests use Vitest (`vitest.config.mts`, jsdom, setup in
`test/vitest/setup.ts`). Test files live next to the code as `*.test.ts(x)`.

```bash
npm run test                                              # Run all tests
npx vitest run src/features/dashboard/lib/orderDisplay.test.ts   # One file
npx vitest run -t "test name"                             # One test by name
```

Embedded components render inside Polaris `AppProvider` and `NextIntlClientProvider`
with the real message files (see `renderEmbedded` in
`src/features/dashboard/skins/embedded/components/embeddedTestUtils.tsx`).
Validate code changes with `npx tsc --noEmit`, `npm run lint`, and relevant Vitest tests. Run a production build when the change needs build or route verification; it is unnecessary for skill-only documentation edits. See the shared localization skill for isolated build output and preserving existing `tsconfig.json` edits.

The production TypeScript project excludes `test/e01-smoke`, which is a separate Next.js app with its own generated route globals. Use `npm run typecheck` to check both projects, or `npm run smoke:e02:typecheck` for the fixture alone. Do not import the fixture's `next-env.d.ts` into the root project: its `LayoutProps` and route declarations conflict with the production app's generated types. Keep production `.next/types` and `.next/dev/types` validation enabled.

## Project Overview

- Framework: Next.js 16 (App Router) with React 19
- Language: TypeScript (strict mode)
- Styling: Tailwind CSS 4 + shadcn/ui primitives (CVA + Radix)
- i18n: next-intl (locales: `ar` default, `en`, `ur`, `es`, `fr`, `tr`; listed in `src/shared/lib/locale.ts`). Messages in `public/messages/{locale}.json`
- Auth: Dual-mode — Supabase (standalone) / Shopify App Bridge (embedded)
- State: React hooks for local state; TanStack React Query for server state (`src/shared/query`)
- API client: `fetchWithAuth` / `api.*` in `src/shared/lib/auth.ts`

## Source Layout

```text
src/
  app/
    globals.css           # The only theme surface (tokens, @theme, type scale)
    [locale]/             # Locale-prefixed routes: (public) (auth) (embedded) dashboard billing ...
  features/<name>/        # admin billing dashboard docs marketing onboarding order-imports orders settings
                          # api/ hooks/ model/ ui/ skins/{standalone,embedded} + index.ts barrel
  shared/
    ui/                   # Primitives (shadcn-style, CVA + Radix), barrel-exported via index.ts
    layout/               # Shells (AppLayout, StandaloneLayout, EmbeddedLayout, Header, Footer, AkeedLogo)
    theme/                # Light/dark/system theme provider, storage, no-flash script
    auth/                 # AuthGuard, EmbeddedAuthGate
    hooks/                # Cross-feature hooks (useAkeedMode, useLocaleInfo, ...)
    lib/                  # auth (api client), http, locale, embedded-context, utils (cn), money, seo
    query/                # QueryProvider
    config/ types/        # Shared config and *.model.ts types
```

Module boundaries are enforced by ESLint: `shared/{lib,hooks,types,ui}` never
import `features`; features never import `shared/layout` or `shared/auth`;
`marketing`, `onboarding` and `dashboard` do not import each other. The legacy
`@/components`, `@/lib`, `@/hooks`, `@/types`, `@/config` aliases are banned.

## Design Tokens & Styling

**Tailwind v4 does not read `tailwind.config.*`.** The single theme surface is
the `@theme` block in `src/app/globals.css`. A `tailwind.config.ts` existed here
until it was removed; because v4 silently ignored it, every semantic utility
(`bg-primary`, `text-muted-foreground`, `border-input`, `animate-accordion-*`)
emitted no CSS, and the codebase drifted to ~1,700 raw palette classes. If a
utility needs to exist, declare it in `globals.css` — nowhere else.

Use the token, not the literal:

| Instead of | Use |
| --- | --- |
| `bg-emerald-600` / `bg-emerald-700` | `bg-primary`, `hover:bg-primary-hover` |
| `text-emerald-600` | `text-primary` |
| `bg-emerald-50` + `ring-emerald-100` | `bg-primary-subtle` + `ring-primary-border` |
| `text-slate-500` | `text-muted-foreground` |
| `border-slate-200` / `border-gray-200` | `border-border` |
| `shadow-[0_14px_32px_rgba(...)]` | `shadow-raised` / `shadow-card` / `shadow-overlay` / `shadow-brand` / `shadow-sticky` |
| `text-4xl sm:text-5xl xl:text-6xl` | `text-display` / `text-h1` / `text-h2` / `text-h3` / `text-lead` / `text-body` |
| `rounded-xl` / `rounded-2xl` ad hoc | `rounded-control` / `rounded-card` / `rounded-panel` |

- **slate is the only neutral family.** stone/zinc/gray are lint errors outside
  `src/shared/ui/**`, which is where tokens are defined in concrete terms.
- **Contrast:** `--primary` is emerald-700, not emerald-600 — white on
  emerald-600 is 3.35:1 and fails WCAG AA. Never pair `text-white` with a fill
  lighter than `--primary`, including on `hover:`.
- **Arabic is the default locale.** Never apply `tracking-tight` or
  `leading-none` to Arabic text — tightening breaks joined letterforms and
  `leading-none` clips descenders. Both are neutralised under `[lang='ar']` in
  `globals.css`, but prefer the type scale, which already carries per-script
  line-height via `--leading-*`.
- Use logical properties (`ps-`/`pe-`/`ms-`/`me-`/`start-`/`end-`), never
  `pl-`/`pr-`/`left-`/`right-`, so RTL works without a conditional.
- Motion goes through `--ease-out-quint` / `--ease-spring`. Scroll-reveal on
  marketing sections uses `features/marketing/ui/components/Reveal.tsx`, which
  already honours `prefers-reduced-motion` — don't hand-roll another.
- Polaris CSS is imported only inside the embedded layout shell. Embedded skins
  should look like Shopify Admin; do not apply these tokens there.

## Code Style

### Formatting (Prettier)

- No semicolons
- Single quotes
- 2-space indentation
- Trailing commas: `es5`
- Print width: 80
- Tailwind class sorting via `prettier-plugin-tailwindcss`

### TypeScript

- Strict mode enabled
- Use `type` imports for type-only values: `import type { Foo } from '...'`
- Prefer interfaces for component props, `type` aliases for unions/intersections
- Avoid `any`; use `unknown` and narrow with type guards
- Model files use the `.model.ts` suffix and live in the feature (`src/features/<name>/model/`) or, when shared, in `src/shared/types/`

### Imports

- Use the `@/*` path alias for all `src/` imports (maps to `./src/*`)
- Never use relative paths that climb more than one level (`../../` is too deep — use `@/`)
- Group imports in this order (no blank lines required, but keep consistent):
  1. React / Next.js / third-party packages
  2. `@/` internal imports (lib, hooks, components, types, config)
  3. Relative sibling/child imports
- UI primitives can be imported from the barrel: `import { Button, Input } from '@/shared/ui'`

### Components

- Use named function exports for components (not default, except page/layout files)
- Page components (`page.tsx`, `layout.tsx`) may use default exports
- Section components use default exports (dynamic import pattern)
- Client components must have `'use client'` directive at the top
- Separate domain logic into custom hooks (`src/features/<name>/hooks/use*.ts`, or `src/shared/hooks/` when cross-feature), keep components thin
- Use `cn()` from `@/shared/lib/utils` for conditional Tailwind classes
- Use `forwardRef` for primitive UI components that wrap HTML elements
- Set `displayName` on `forwardRef` components

### Naming Conventions

- Files: PascalCase for components (`Button.tsx`), camelCase for hooks/utils (`useHeader.ts`, `auth.ts`)
- Types: PascalCase (`UserProfile`, `BillingConfig`), model files use `.model.ts` suffix
- Hooks: `use` prefix, camelCase (`useAkeedMode`, `useDashboard`)
- Constants/config: camelCase for objects (`faqs`), UPPER_SNAKE for primitive constants (`ROI_DATA`, `AUTH_ROUTES`)
- Component props: `{ComponentName}Props` interface

### Error Handling

- API errors: use `getErrorMessage()` from `src/shared/lib/http.ts` to extract backend messages
- Form validation: Zod schemas + `@hookform/resolvers/zod` with react-hook-form
- Async errors in hooks: catch, log with `console.error('[Context] message:', error)`, set error state
- Use bracket-prefixed log tags: `[Auth]`, `[Akeed]`, `[Onboarding]`
- Never silently swallow errors; at minimum log them

## Runtime Modes — Critical Rules

The app runs in two modes detected by `useAkeedMode()`:

|              | Embedded (Shopify)               | Standalone (SaaS)                   |
| ------------ | -------------------------------- | ----------------------------------- |
| Detection    | URL has `shop` + `host` params   | No `shop`/`host` params             |
| Auth token   | Shopify App Bridge session token | Supabase JWT                        |
| Layout shell | `EmbeddedLayout` (Polaris Frame) | `StandaloneLayout` (custom sidebar) |
| UI kit       | Shopify Polaris components       | Tailwind/shadcn components          |

Rules:

- Never put mode-branching logic inside skin/UI JSX; use hooks or resolver patterns
- Always use `fetchWithAuth` / `api.*` for backend calls — never raw `fetch` with manual tokens
- Test changes against both modes when touching auth, layout, or API code

## i18n — Locale Requirements

- All user-facing text must come from `next-intl` translation keys
- When adding text, update `public/messages/ar.json`, `en.json`, `ur.json`, `es.json`, `fr.json` and `tr.json` (Urdu, Spanish, French and Turkish have no `admin*` namespaces)
- Use `useTranslations('namespace')` in client components
- Locale routing is enforced by middleware; all routes are under `/{locale}/`
- RTL support: Arabic (`ar`) renders RTL; use `useLocaleInfo()` for `isRTL` checks
- Default locale is `ar` (Arabic) — never assume English-first

## API & Auth

- All authenticated requests go through `src/shared/lib/auth.ts` (`api.get`, `api.post`, etc.)
- Backend base URL: `NEXT_PUBLIC_API_URL` env var (defaults to `http://localhost:3000`)
- Shopify auth paths are proxied via `next.config.ts` rewrites
- On 401, standalone mode auto-redirects to login; embedded mode logs error only

## Environment Variables

Required variables (see `.env.local`):

- `NEXT_PUBLIC_API_URL` — Backend API base URL
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase auth
- `NEXT_PUBLIC_SHOPIFY_API_KEY` — Shopify App Bridge

Optional:

- `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` — `true` offers Google on standalone login
  and signup. Defaults to disabled. Configure Google Cloud and Supabase first;
  see `docs/GOOGLE_AUTH.md`. The Google secret stays in Supabase provider settings.

- `NEXT_PUBLIC_AKEED_WHATSAPP_NUMBER` — Akeed's own WhatsApp sender number in
  international format, digits only (e.g. `201001234567`, no `+`). Standalone
  onboarding's test step deep-links to `https://wa.me/<number>` from its
  phone-only "Open WhatsApp" button; when unset, the button is hidden.

- `NEXT_PUBLIC_EASYORDERS_CONNECT_ENABLED` — `true` offers EasyOrders as a
  start route: a card on the homepage, a row in the first signup step and an
  item in the hero logo strip. Unset or anything else leaves it
  out of all three. Turn the backend `EASYORDERS_CONNECT_ENABLED` on first.
- `NEXT_PUBLIC_OWN_NUMBER_PRICING_ENABLED` — `true` adds the merchant's own
  WhatsApp number to the public pricing section: the per-message rate beside
  Akeed's, both coverage figures on the credit slider, and each Shopify plan's
  two message allowances. Unset or anything else keeps the credit pricing
  alone. Signed-in screens ignore it and follow the organisation's own-number
  availability from the API.

  **Launch step:** the help-center article `own-whatsapp-number` and the
  FAQ/getting-started lines that mention connecting a number were held back
  in commit `10e9f7b`. Run `git revert 10e9f7b` before the backend
  `WHATSAPP_OWN_NUMBER_CONNECT_ENABLED` goes on in production.

- `NEXT_PUBLIC_WOOCOMMERCE_CONNECT_ENABLED` — the same for WooCommerce. Turn the backend `WOOCOMMERCE_CONNECT_ENABLED` on first.

- `NEXT_PUBLIC_META_PIXEL_ID` — the Meta Pixel the standalone site reports
  to (`src/shared/config/metaPixel.ts`). The production build sets the
  production Pixel (a GitHub repository variable); unset, the dev Pixel is
  used. The backend's `META_PIXEL_ID` must name the same Pixel, or the
  browser and server `CompleteRegistration` events are not deduplicated.

Signup is two steps on one route: `/signup` asks where the orders come from
(`getStartRoutes()` in `src/shared/config/commerceSources.ts`), and
`/signup?source=<id>` is the account form for that source. Shopify is an
external link to the App Store listing and never reaches the form.

Never commit `.env.local` or files containing secrets.

## Common Pitfalls

- Polaris CSS is imported only inside `EmbeddedLayout` — never import it globally
- `suppressHydrationWarning` is used on interactive elements; keep this when wrapping Radix primitives
- Dynamic imports (`next/dynamic` with `{ ssr: false }`) are used for modals and heavy client components

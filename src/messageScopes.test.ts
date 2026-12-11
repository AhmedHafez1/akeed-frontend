import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import en from '../public/messages/en.json'
import {
  MESSAGE_SCOPES,
  MESSAGE_SCOPE_NAMES,
  pickMessages,
  type MessageScope,
} from '@/shared/lib/messageScopes'

/*
 * Each route's providers must send every message key its components read.
 * This follows the imports from every route file, collects the keys passed
 * to `useTranslations` and its `t()` calls, and checks them against the
 * groups the root provider leaves out and the route layouts add back.
 */

const SRC = path.resolve(__dirname)
const APP = path.join(SRC, 'app', '[locale]')

/** Components whose namespace comes from a prop: the values callers pass. */
const DYNAMIC_NAMESPACES: Record<string, string[]> = {
  'features/onboarding/skins/connect/DisconnectSourceDialog.tsx': [
    'easyOrdersConnect',
    'wooCommerceConnect',
  ],
  'features/onboarding/skins/connect/SourceNumberStep.tsx': [
    'easyOrdersConnect',
    'wooCommerceConnect',
  ],
}

const rel = (file: string) => path.relative(SRC, file).replaceAll('\\', '/')

function resolveImport(from: string, spec: string): string | null {
  let base: string
  if (spec.startsWith('@/')) base = path.join(SRC, spec.slice(2))
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(from), spec)
  else return null
  if (fs.existsSync(base) && fs.statSync(base).isFile()) return base
  for (const ext of ['.tsx', '.ts', '/index.tsx', '/index.ts']) {
    if (fs.existsSync(base + ext)) return base + ext
  }
  return null
}

interface ModuleInfo {
  imports: { to: string; names: string[] | null }[]
  reexports: { name: string; from: string; to: string }[]
  stars: string[]
  local: Set<string>
  /** Message keys read, as paths ('' is the whole tree). */
  keys: Set<string>
  dynamic: boolean
}

const modules = new Map<string, ModuleInfo>()

function stringArg(node: ts.Expression | undefined): string | null {
  if (!node) return null
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text
  }
  return null
}

const join = (ns: string, key: string) =>
  ns && key ? `${ns}.${key}` : ns || key

/**
 * The fixed part of a key: a literal, or the whole segments before the first
 * substitution of a template (`linkError.${code}` reads under linkError).
 */
function keyPrefix(node: ts.Expression | undefined): string | null {
  const literal = stringArg(node)
  if (literal !== null) return literal
  if (node && ts.isTemplateExpression(node)) {
    const head = node.head.text
    const end = head.lastIndexOf('.')
    return end > 0 ? head.slice(0, end) : null
  }
  return null
}

/** The block a declaration lives in, where its name can be used. */
function scopeOf(node: ts.Node): ts.Node {
  let scope = node.parent
  while (!ts.isBlock(scope) && !ts.isSourceFile(scope)) scope = scope.parent
  return scope
}

/** The keys read through one `useTranslations` result. */
function keysThrough(name: ts.Identifier, ns: string, keys: Set<string>) {
  const visit = (node: ts.Node) => {
    if (
      ts.isIdentifier(node) &&
      node !== name &&
      node.text === name.text &&
      !(ts.isPropertyAccessExpression(node.parent) && node.parent.name === node)
    ) {
      let callee: ts.Node = node
      if (
        ts.isPropertyAccessExpression(node.parent) &&
        node.parent.expression === node
      ) {
        callee = node.parent
      }
      const call = callee.parent
      if (ts.isCallExpression(call) && call.expression === callee) {
        const key = keyPrefix(call.arguments[0])
        keys.add(key === null ? ns : join(ns, key))
      } else {
        // Passed on to other code: any key under the namespace.
        keys.add(ns)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(scopeOf(name))
}

function parseModule(file: string): ModuleInfo {
  const cached = modules.get(file)
  if (cached) return cached
  const sf = ts.createSourceFile(
    file,
    fs.readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true
  )
  const info: ModuleInfo = {
    imports: [],
    reexports: [],
    stars: [],
    local: new Set(),
    keys: new Set(),
    dynamic: false,
  }
  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st)) {
      const clause = st.importClause
      if (clause?.isTypeOnly) continue
      const to = resolveImport(
        file,
        (st.moduleSpecifier as ts.StringLiteral).text
      )
      if (!to) continue
      let names: string[] | null = null
      if (
        clause &&
        !clause.name &&
        clause.namedBindings &&
        ts.isNamedImports(clause.namedBindings)
      ) {
        names = clause.namedBindings.elements
          .filter((el) => !el.isTypeOnly)
          .map((el) => (el.propertyName ?? el.name).text)
        if (names.length === 0) continue
      }
      info.imports.push({ to, names })
    } else if (ts.isExportDeclaration(st)) {
      if (st.isTypeOnly) continue
      const exportClause = st.exportClause
      if (!st.moduleSpecifier) {
        if (exportClause && ts.isNamedExports(exportClause)) {
          for (const el of exportClause.elements) info.local.add(el.name.text)
        }
        continue
      }
      const to = resolveImport(
        file,
        (st.moduleSpecifier as ts.StringLiteral).text
      )
      if (!to) continue
      if (!exportClause) info.stars.push(to)
      else if (ts.isNamedExports(exportClause)) {
        for (const el of exportClause.elements) {
          if (el.isTypeOnly) continue
          info.reexports.push({
            name: el.name.text,
            from: (el.propertyName ?? el.name).text,
            to,
          })
        }
      }
    } else {
      const mods = ts.canHaveModifiers(st) ? ts.getModifiers(st) : undefined
      if (!mods?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue
      if (mods.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) {
        info.local.add('default')
      }
      if (ts.isVariableStatement(st)) {
        for (const decl of st.declarationList.declarations) {
          if (ts.isIdentifier(decl.name)) info.local.add(decl.name.text)
        }
      } else if (
        (ts.isFunctionDeclaration(st) ||
          ts.isClassDeclaration(st) ||
          ts.isEnumDeclaration(st)) &&
        st.name
      ) {
        info.local.add(st.name.text)
      }
    }
  }

  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        const spec = stringArg(node.arguments[0])
        const to = spec ? resolveImport(file, spec) : null
        if (to) info.imports.push({ to, names: null })
      } else if (
        ts.isIdentifier(node.expression) &&
        node.expression.text === 'useTranslations'
      ) {
        const arg = node.arguments[0]
        const ns = arg ? stringArg(arg) : ''
        if (ns === null) {
          info.dynamic = true
        } else if (
          ts.isVariableDeclaration(node.parent) &&
          ts.isIdentifier(node.parent.name)
        ) {
          keysThrough(node.parent.name, ns, info.keys)
        } else {
          info.keys.add(ns)
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)

  if (info.dynamic) {
    const namespaces = DYNAMIC_NAMESPACES[rel(file)]
    if (!namespaces) {
      throw new Error(
        `${rel(file)} passes a variable to useTranslations: list its namespaces in DYNAMIC_NAMESPACES`
      )
    }
    for (const ns of namespaces) info.keys.add(ns)
  }
  modules.set(file, info)
  return info
}

/** The files that define `name` when it is imported from `file`. */
function provider(
  file: string,
  name: string,
  seen = new Set<string>()
): string | null {
  const id = `${file}#${name}`
  if (seen.has(id)) return null
  seen.add(id)
  const info = parseModule(file)
  if (info.local.has(name)) return file
  for (const re of info.reexports) {
    if (re.name === name) return provider(re.to, re.from, seen)
  }
  for (const star of info.stars) {
    const found: string | null = provider(star, name, seen)
    if (found) return found
  }
  return null
}

/** Every file the entries import, following barrels only for used names. */
function closure(entries: string[]) {
  const seen = new Map<string, boolean>()
  const stack = entries.map((file) => ({ file, whole: true }))
  while (stack.length) {
    const { file, whole } = stack.pop()!
    const before = seen.get(file)
    if (before === true || (before === false && !whole)) continue
    seen.set(file, whole)
    const info = parseModule(file)
    for (const imp of info.imports) {
      if (!imp.names) {
        stack.push({ file: imp.to, whole: true })
        continue
      }
      for (const name of imp.names) {
        const found = provider(imp.to, name)
        stack.push({ file: found ?? imp.to, whole: !found })
      }
    }
    if (whole) {
      for (const re of info.reexports) stack.push({ file: re.to, whole: true })
      for (const star of info.stars) stack.push({ file: star, whole: true })
    }
  }
  return [...seen.keys()]
}

const ROUTE_FILES = new Set([
  'page.tsx',
  'error.tsx',
  'loading.tsx',
  'not-found.tsx',
  'template.tsx',
  'default.tsx',
])

function routeFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return routeFiles(full)
    return ROUTE_FILES.has(entry.name) ? [full] : []
  })
}

/** The layouts between a route file and the root layout, root excluded. */
function layoutsOf(file: string) {
  const layouts: string[] = []
  for (let dir = path.dirname(file); dir.length > APP.length; ) {
    const layout = path.join(dir, 'layout.tsx')
    if (fs.existsSync(layout)) layouts.push(layout)
    dir = path.dirname(dir)
  }
  return layouts
}

function scopesOf(layout: string): MessageScope[] {
  const text = fs.readFileSync(layout, 'utf8')
  const match = /<ScopedIntlProvider[\s\S]*?scopes=\{\[([^\]]*)\]\}/.exec(text)
  if (!match) return []
  return [...match[1].matchAll(/'([A-Za-z]+)'/g)].map(
    (m) => m[1] as MessageScope
  )
}

const within = (key: string, prefix: string) =>
  key === prefix || key.startsWith(`${prefix}.`)

/** Keys the providers do not send, for a set of files and scopes. */
function missingKeys(files: string[], scopes: MessageScope[]) {
  const missing: string[] = []
  for (const file of files) {
    for (const key of parseModule(file).keys) {
      for (const name of MESSAGE_SCOPE_NAMES) {
        if (scopes.includes(name)) continue
        const scope = MESSAGE_SCOPES[name]
        const kept = (scope.rootKeeps as readonly string[]).some((keep) =>
          within(key, keep)
        )
        const left = scope.paths.some(
          (p) => within(key, p) || (key === '' ? true : within(p, key))
        )
        if (left && !kept) missing.push(`${rel(file)} reads '${key}' (${name})`)
      }
    }
  }
  return missing
}

describe('message scopes', () => {
  const rootLayout = path.join(APP, 'layout.tsx')
  const rootClosure = closure([rootLayout])
  const rootSet = new Set(rootClosure)

  it('the layouts every page renders read only root messages', () => {
    expect(missingKeys(rootClosure, [])).toEqual([])
  })

  it.each(routeFiles(APP).map((file) => [rel(file), file]))(
    '%s gets every message it reads',
    (_name, file) => {
      const layouts = layoutsOf(file)
      const scopes = layouts.flatMap(scopesOf)
      const files = closure([file, ...layouts]).filter((f) => !rootSet.has(f))
      expect(missingKeys(files, scopes)).toEqual([])
    }
  )

  it('every scoped path exists in the messages', () => {
    for (const scope of Object.values(MESSAGE_SCOPES)) {
      for (const p of [...scope.paths, ...scope.rootKeeps]) {
        const value = p
          .split('.')
          .reduce<unknown>(
            (node, part) =>
              node && typeof node === 'object'
                ? (node as Record<string, unknown>)[part]
                : undefined,
            en
          )
        expect(value, p).toBeDefined()
      }
    }
  })

  it('pickMessages leaves out the scoped groups and keeps what the root needs', () => {
    const root = pickMessages(en)
    expect(root).not.toHaveProperty('adminTemplates')
    expect(root).not.toHaveProperty('orderImport.upload')
    expect(root).toHaveProperty('orderImport.entry', en.orderImport.entry)
    expect(root).toHaveProperty('dashboard', en.dashboard)

    const admin = pickMessages(en, ['admin'])
    expect(admin).toHaveProperty('adminTemplates', en.adminTemplates)
    expect(admin).not.toHaveProperty('orderImport.upload')
    expect(pickMessages(en, MESSAGE_SCOPE_NAMES)).toEqual(en)
  })
})

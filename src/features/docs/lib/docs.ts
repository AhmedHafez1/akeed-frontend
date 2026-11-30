import 'server-only'

import { z } from 'zod'
import { locales } from '@/i18n'
import type { Locale } from '@/i18n'
import type {
  DocListItem,
  ParsedDoc,
  RawDoc,
} from '@/features/docs/model/docs.model'
import { rawDocs } from '@/features/docs/generated/docs-content'

const DEFAULT_ORDER = 999

const frontmatterSchema = z.object({
  title: z.string().trim().min(1, 'title is required'),
  description: z.string().trim().min(1).optional(),
  order: z.number().int().nonnegative().optional(),
  slug: z.string().trim().min(1).optional(),
})

function assertLocale(locale: string): asserts locale is Locale {
  if (!locales.includes(locale as Locale)) {
    throw new Error(`Unsupported docs locale: ${locale}`)
  }
}

function toSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\.md$/i, '')
    .replace(/[^a-z0-9\u0600-\u06ff-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

function sortDocs<T extends { order: number; title: string }>(docs: T[]): T[] {
  return [...docs].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order
    return a.title.localeCompare(b.title)
  })
}

function parseDoc(locale: Locale, raw: RawDoc): ParsedDoc {
  const parsed = frontmatterSchema.safeParse(raw.data)
  if (!parsed.success) {
    throw new Error(
      `Invalid frontmatter in ${locale}/${raw.fileName}: ${parsed.error.message}`
    )
  }

  const slug = toSlug(parsed.data.slug ?? raw.fileName)

  return {
    locale,
    slug,
    title: parsed.data.title,
    description: parsed.data.description,
    order: parsed.data.order ?? DEFAULT_ORDER,
    content: raw.content,
  }
}

export async function getAllDocs(localeInput: string): Promise<ParsedDoc[]> {
  assertLocale(localeInput)
  const locale = localeInput

  const docs = rawDocs
    .filter((raw) => raw.locale === locale)
    .map((raw) => parseDoc(locale, raw))

  return sortDocs(docs)
}

export async function getDocBySlug(
  localeInput: string,
  slugInput: string
): Promise<ParsedDoc | null> {
  const docs = await getAllDocs(localeInput)
  const normalizedSlug = toSlug(slugInput)
  return docs.find((doc) => doc.slug === normalizedSlug) ?? null
}

export async function getAllDocSlugs(localeInput: string): Promise<string[]> {
  const docs = await getAllDocs(localeInput)
  return docs.map((doc) => doc.slug)
}

export async function getDocList(localeInput: string): Promise<DocListItem[]> {
  const docs = await getAllDocs(localeInput)
  return docs.map((doc) => ({
    locale: doc.locale,
    slug: doc.slug,
    title: doc.title,
    description: doc.description,
    order: doc.order,
  }))
}

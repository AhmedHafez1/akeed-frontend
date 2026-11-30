import type { Locale } from '@/i18n'

export interface DocFrontmatter {
  title: string
  description?: string
  order?: number
  slug?: string
}

/** A guide from content/docs as the build embeds it. */
export interface RawDoc {
  locale: string
  fileName: string
  data: Record<string, unknown>
  content: string
}

export interface ParsedDoc {
  locale: Locale
  slug: string
  title: string
  description?: string
  order: number
  content: string
}

export interface DocListItem {
  locale: Locale
  slug: string
  title: string
  description?: string
  order: number
}

export interface DocNavItem {
  slug: string
  title: string
  description?: string
  href: string
  order: number
}

export interface DocPagerItem {
  slug: string
  title: string
  href: string
}

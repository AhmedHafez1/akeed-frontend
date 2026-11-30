import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { describe, expect, it } from 'vitest'
import { SUPPORTED_LOCALES } from '@/shared/lib/locale'
import { getAllDocs, getDocBySlug } from './docs'

const DOCS_ROOT = path.join(process.cwd(), 'content', 'docs')

function guidesOnDisk(locale: string) {
  const directory = path.join(DOCS_ROOT, locale)
  return readdirSync(directory)
    .filter((fileName) => fileName.endsWith('.md'))
    .map((fileName) => {
      const { data, content } = matter(
        readFileSync(path.join(directory, fileName), 'utf8')
      )
      return { slug: String(data.slug), content }
    })
}

describe('help guides built into the app', () => {
  it.each(SUPPORTED_LOCALES)(
    'match content/docs/%s, guide for guide',
    async (locale) => {
      const onDisk = guidesOnDisk(locale)
      const built = await getAllDocs(locale)

      expect(built.map((doc) => doc.slug).sort()).toEqual(
        onDisk.map((doc) => doc.slug).sort()
      )
      for (const guide of onDisk) {
        const doc = built.find(({ slug }) => slug === guide.slug)
        expect(doc?.content).toBe(guide.content)
      }
    }
  )

  it('finds a guide by slug and nothing for an unknown one', async () => {
    expect((await getDocBySlug('en', 'server-api'))?.title).toBeTruthy()
    expect(await getDocBySlug('en', 'no-such-guide')).toBeNull()
  })
})

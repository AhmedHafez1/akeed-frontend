import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ar from '../../../public/messages/ar.json'
import { LegalDocumentPage } from './LegalDocumentPage'

describe('LegalDocumentPage', () => {
  it('renders each blank-line-separated block of a section as a paragraph', () => {
    render(
      <LegalDocumentPage
        eyebrow="Terms"
        title="Terms of Service"
        lastUpdated="Last updated"
        intro="Intro"
        sections={[
          { title: '1. One', body: 'Single paragraph.' },
          { title: '2. Two', body: 'First block.\n\nSecond block.' },
        ]}
        locale="en"
        primaryLinkLabel="Home"
        secondaryLinkHref="/privacy"
        secondaryLinkLabel="Privacy"
        isRTL={false}
      />
    )

    expect(screen.getByText('Single paragraph.').tagName).toBe('P')
    expect(screen.getByText('First block.').tagName).toBe('P')
    expect(screen.getByText('Second block.').tagName).toBe('P')
  })

  it('ships the prohibited activities section as four Arabic paragraphs', () => {
    expect(ar.legal.termsSection6Title).toBe('6. الأنشطة المحظورة')
    expect(ar.legal.termsSection6Body.split('\n\n')).toHaveLength(4)
  })
})

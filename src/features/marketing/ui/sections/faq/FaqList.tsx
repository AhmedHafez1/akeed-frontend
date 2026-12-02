'use client'

import { useState } from 'react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/shared/ui/accordion'

export interface FaqEntry {
  key: string
  question: string
  answer: string
}

interface FaqListProps {
  items: readonly FaqEntry[]
  onExpand?: (key: string) => void
}

/** Questions as hairline-separated rows, all closed, one open at a time. */
export function FaqList({ items, onExpand }: FaqListProps) {
  const [open, setOpen] = useState('')

  return (
    <Accordion
      type="single"
      collapsible
      value={open}
      onValueChange={(value) => {
        setOpen(value)
        if (value) onExpand?.(value)
      }}
      className="border-border border-t"
    >
      {items.map((item) => (
        <AccordionItem
          key={item.key}
          value={item.key}
          className="border-border hover:bg-primary/4 data-[state=open]:bg-primary/7 transition-colors"
        >
          <AccordionTrigger className="text-foreground data-[state=open]:text-primary focus-visible:ring-ring min-h-14 gap-4 rounded-lg px-3 py-3.5 text-start text-[0.9375rem] leading-(--leading-body) font-semibold hover:no-underline focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset motion-reduce:transition-none lg:min-h-16 lg:px-4 lg:text-[1.0625rem] [&>svg]:size-4.5 motion-reduce:[&>svg]:transition-none [&[data-state=open]>svg]:text-current">
            {item.question}
          </AccordionTrigger>
          <AccordionContent className="text-foreground/85 px-3 pb-4.5 text-[0.9375rem] leading-(--leading-body) text-pretty lg:px-4 lg:text-base">
            {item.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

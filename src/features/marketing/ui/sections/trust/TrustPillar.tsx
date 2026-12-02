import type { CSSProperties, ReactNode } from 'react'

interface TrustPillarProps {
  /** Zero-based, for the slight stagger of the entrance. */
  index: number
  art: ReactNode
  title: string
  description: string
  /** A quiet link to the page that backs the statement. */
  link?: ReactNode
}

/**
 * One reason to trust Akeed, on the open page: beside its words on a phone,
 * above them from tablet up.
 */
export function TrustPillar({
  index,
  art,
  title,
  description,
  link,
}: TrustPillarProps) {
  return (
    <li
      style={{ '--trs-i': index } as CSSProperties}
      className="flex min-w-0 items-center gap-5 md:flex-col md:self-start md:text-center"
    >
      <div aria-hidden className="trs-art h-17.5 w-22 shrink-0 md:h-29 md:w-36">
        {art}
      </div>
      {/* Plain class strings: `cn` would drop a type size beside a colour. */}
      <div className="min-w-0">
        <h3 className="text-foreground text-[1.125rem] leading-(--leading-title) font-bold text-balance md:text-[1.375rem]">
          {title}
        </h3>
        <p className="text-muted-foreground text-[0.9375rem] leading-(--leading-body) text-pretty md:mx-auto md:mt-1 md:max-w-72 md:text-[1rem] md:text-balance">
          {description}
        </p>
        {link}
      </div>
    </li>
  )
}

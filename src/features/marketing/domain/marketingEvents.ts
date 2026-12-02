import { trackGoogleEvent } from '@/shared/lib/googleAnalytics'

/** What a visitor does in the pricing and FAQ sections. */
export type MarketingEvent =
  | 'pricing_section_viewed'
  | 'pricing_calculator_used'
  | 'pricing_signup_clicked'
  | 'pricing_shopify_listing_clicked'
  | 'faq_question_expanded'
  | 'faq_full_page_clicked'
  | 'faq_support_clicked'

export function trackMarketingEvent(
  name: MarketingEvent,
  params?: Record<string, string>
): void {
  trackGoogleEvent(name, params)
}

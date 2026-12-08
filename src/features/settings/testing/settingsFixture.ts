import {
  getMessageLanguageDirection,
  type MessageLanguage,
} from '@/shared/lib/messageLanguage'
import { templateMessageFixture } from '@/shared/lib/templateMessageFixture'
import type { SettingsResponse, TemplateStyleLock } from '../api/settingsApi'

/** What the response holds for the languages that are not live. */
const NOT_LIVE = { ur: null, es: null, fr: null, tr: null } as const
const NO_STYLES = { ur: [], es: [], fr: [], tr: [] }

const message = (
  greeting: string,
  body: string,
  confirm: string,
  direction: 'rtl' | 'ltr' = 'ltr'
) =>
  templateMessageFixture(
    [greeting, body, 'Total: {{total}}'],
    [confirm, 'Cancel'],
    { direction }
  )

const style = (
  language: MessageLanguage,
  variant: string,
  greeting: string,
  availability?: TemplateStyleLock
): SettingsResponse['template']['variants']['ar'][number] => ({
  language,
  variant,
  ...(availability ? { availability } : {}),
  metaTemplateName: `template_${variant}`,
  metaLanguageCode: language,
  bodyParameterOrder: ['customer', 'store', 'order', 'total'],
  message: message(
    greeting,
    `${variant} #{{order}}`,
    'OK',
    getMessageLanguageDirection(language)
  ),
})

/**
 * Urdu before it is live: one message WhatsApp is still reviewing and one it
 * approved that is not switched on. Neither can be chosen.
 */
export function awaitingUrduSettingsFixture(
  overrides: Parameters<typeof settingsResponseFixture>[0] = {}
): SettingsResponse {
  const response = settingsResponseFixture(overrides)
  return {
    ...response,
    template: {
      ...response.template,
      variants: {
        ...response.template.variants,
        ur: [
          style('ur', 'standard_v1', 'السلام علیکم', 'in_review'),
          style('ur', 'short_v1', 'آپ کا آرڈر', 'not_enabled'),
        ],
      },
    },
  }
}

/** Urdu once staff made an approved message its default. */
export function liveUrduSettingsFixture(
  overrides: Parameters<typeof settingsResponseFixture>[0] = {}
): SettingsResponse {
  const response = settingsResponseFixture(overrides)
  const styles = [
    style('ur', 'standard_v1', 'السلام علیکم'),
    style('ur', 'short_v1', 'آپ کا آرڈر'),
  ]
  return {
    ...response,
    template: {
      ...response.template,
      liveLanguages: ['ar', 'en', 'ur'],
      defaults: { ...response.template.defaults, ur: 'standard_v1' },
      selected: { ...response.template.selected, ur: 'standard_v1' },
      variants: { ...response.template.variants, ur: styles },
      messages: { ...response.template.messages, ur: styles[0].message },
    },
  }
}

/**
 * Turkish before it is live. Staff have submitted the standard confirmation
 * and WhatsApp is reviewing it; the short one is approved but not switched
 * on. A draft that was never submitted has no row here at all.
 */
export function awaitingTurkishSettingsFixture(
  overrides: Parameters<typeof settingsResponseFixture>[0] = {}
): SettingsResponse {
  const response = settingsResponseFixture(overrides)
  return {
    ...response,
    template: {
      ...response.template,
      variants: {
        ...response.template.variants,
        tr: [
          style('tr', 'standard_v1', 'Merhaba', 'in_review'),
          style('tr', 'short_v1', 'Siparişiniz alındı', 'not_enabled'),
        ],
      },
    },
  }
}

/** Turkish once WhatsApp approved both confirmations and staff set a default. */
export function liveTurkishSettingsFixture(
  overrides: Parameters<typeof settingsResponseFixture>[0] = {}
): SettingsResponse {
  const response = settingsResponseFixture(overrides)
  const styles = [
    style('tr', 'standard_v1', 'Merhaba'),
    style('tr', 'short_v1', 'Siparişiniz alındı'),
  ]
  return {
    ...response,
    template: {
      ...response.template,
      liveLanguages: ['ar', 'en', 'tr'],
      defaults: { ...response.template.defaults, tr: 'standard_v1' },
      selected: { ...response.template.selected, tr: 'standard_v1' },
      variants: { ...response.template.variants, tr: styles },
      messages: { ...response.template.messages, tr: styles[0].message },
    },
  }
}

/** The style ids the registry is seeded with, per language. */
export const SEEDED_STYLES = {
  ar: ['standard', 'egyptian', 'gulf', 'short'],
  en: ['friendly', 'professional', 'direct', 'short'],
} as const

/**
 * A response that offers every seeded style plus `levantine`, an Arabic
 * style this app has no label for: what staff adding a template looks like.
 */
export function allStylesSettingsFixture(
  overrides: Parameters<typeof settingsResponseFixture>[0] = {}
): SettingsResponse {
  const response = settingsResponseFixture(overrides)
  return {
    ...response,
    template: {
      ...response.template,
      variants: {
        ...NO_STYLES,
        ar: [...SEEDED_STYLES.ar, 'levantine'].map((variant) =>
          style('ar', variant, `مرحبا ${variant}`)
        ),
        en: SEEDED_STYLES.en.map((variant) =>
          style('en', variant, `Hello ${variant}`)
        ),
      },
    },
  }
}

/** A GET /api/settings response for tests; override what a case needs. */
export function settingsResponseFixture(
  overrides: {
    state?: Partial<SettingsResponse['state']>
    billing?: Partial<SettingsResponse['billing']>
  } = {}
): SettingsResponse {
  return {
    state: {
      integrationId: 'int-1',
      source: { platformType: 'shopify', identity: 'test.myshopify.com' },
      onboardingStatus: 'completed',
      isOnboardingComplete: true,
      storeName: 'Togo_Test_A',
      defaultLanguage: 'auto',
      isAutoVerifyEnabled: true,
      assumeCodWhenPaymentMissing: false,
      shippingCurrency: 'USD',
      avgShippingCost: 3,
      billingPlanId: 'starter',
      billingStatus: 'active',
      billingManagement: { mode: 'shopify', canManageBilling: true },
      followUpEnabled: true,
      followUpDelayMinutes: 360,
      escalationEnabled: true,
      escalationDelayMinutes: 1080,
      quietHoursEnabled: true,
      quietHoursStart: '21:00',
      quietHoursEnd: '09:00',
      timezone: 'Africa/Cairo',
      shopTimezone: 'Africa/Cairo',
      sendDelayMinutes: 0,
      merchantWhatsappPhone: '+201001234567',
      testSendLanguage: 'ar',
      permissions: {
        canUpdateConfiguration: true,
        canCompleteOnboarding: false,
      },
      standaloneSetup: null,
      ...overrides.state,
    },
    billing: {
      // Figures as the API returns them for this store; the paid plans'
      // allowances depend on its country.
      plans: [
        {
          id: 'starter',
          name: 'Akeed Starter',
          amount: 0,
          currencyCode: 'USD',
          includedVerifications: 60,
        },
        {
          id: 'basic',
          name: 'Akeed Basic',
          amount: 9.99,
          currencyCode: 'USD',
          includedVerifications: 300,
          allowanceVariesByCountry: true,
        },
        {
          id: 'pro',
          name: 'Akeed Pro',
          amount: 22.99,
          currencyCode: 'USD',
          includedVerifications: 1000,
          allowanceVariesByCountry: true,
        },
        {
          id: 'business',
          name: 'Akeed Scale',
          amount: 49.99,
          currencyCode: 'USD',
          includedVerifications: 2500,
          allowanceVariesByCountry: true,
        },
      ],
      isFreePlanClaimed: true,
      currentPlanId: overrides.state?.billingPlanId ?? 'starter',
      usage: {
        used: 27,
        limit: 30,
        periodStart: '2026-09-01',
        periodEnd: null,
      },
      messagesSentLast30Days: 28,
      ...overrides.billing,
    },
    template: {
      languages: ['ar', 'en', 'ur', 'es', 'fr', 'tr'],
      liveLanguages: ['ar', 'en'],
      defaultPreviewLanguage: 'en',
      defaults: { ar: 'standard', en: 'friendly', ...NOT_LIVE },
      selected: { ar: 'standard', en: 'friendly', ...NOT_LIVE },
      variants: {
        ...NO_STYLES,
        ar: [
          {
            language: 'ar',
            variant: 'standard',
            metaTemplateName: 'akeed_cod_verification_friendly',
            metaLanguageCode: 'ar',
            bodyParameterOrder: ['customer', 'store', 'order', 'total'],
            message: message(
              'أهلًا بك {{customer}} 👋',
              'شكرًا لتسوّقك من {{store}}. طلبك رقم #{{order}} جاهز.',
              'تأكيد الطلب',
              'rtl'
            ),
          },
          {
            language: 'ar',
            variant: 'egyptian',
            metaTemplateName: 'akeed_cod_verification_direct_eg',
            metaLanguageCode: 'ar_EG',
            bodyParameterOrder: ['customer', 'order', 'store', 'total'],
            message: message(
              'أهلًا {{customer}}،',
              'طلبك رقم #{{order}} من {{store}} مستني تأكيدك.',
              'تأكيد وشحن',
              'rtl'
            ),
          },
        ],
        en: [
          {
            language: 'en',
            variant: 'friendly',
            metaTemplateName: 'akeed_cod_verification_friendly',
            metaLanguageCode: 'en',
            bodyParameterOrder: ['customer', 'store', 'order', 'total'],
            message: message(
              'Hi {{customer}}! 👋',
              'Thank you for shopping with {{store}}.',
              'Confirm Order'
            ),
          },
        ],
      },
      messages: {
        ar: message('أهلًا بك {{customer}}', 'شكرًا', 'تأكيد الطلب', 'rtl'),
        en: message('Hi {{customer}}!', 'Thanks', 'Confirm Order'),
        ...NOT_LIVE,
      },
      changeButtons: {
        ar: 'طلب تعديل',
        en: 'Request a change',
        ur: 'تبدیلی کی درخواست',
        es: 'Solicitar un cambio',
        fr: 'Demander une modification',
        tr: 'Değişiklik iste',
      },
    },
  }
}

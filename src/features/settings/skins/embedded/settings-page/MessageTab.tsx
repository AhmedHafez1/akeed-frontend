'use client'

import {
  Badge,
  BlockStack,
  Card,
  ChoiceList,
  Divider,
  InlineGrid,
  InlineStack,
  Select,
  RadioButton,
  Text,
  TextField,
} from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import type { IntegrationOnboardingLanguage } from '@/features/onboarding'
import type { SettingsResponse } from '@/features/settings/api/settingsApi'
import {
  PREVIEW_CUSTOMER_NAMES,
  PREVIEW_ORDER_NUMBER,
  previewTotal,
  templateOpeningLine,
} from '@/features/settings/domain/messagePreview'
import {
  SETTINGS_FIELD_ID,
  STORE_NAME_MAX_LENGTH,
} from '@/features/settings/domain/settingsForm'
import { templateStyleLabel } from '@/features/settings/domain/templateStyleLabel'
import {
  STYLE_LOCK_KEYS,
  useMessageStyles,
} from '@/features/settings/domain/useMessageStyles'
import type { EmbeddedSettingsModel } from '@/features/settings/domain/useEmbeddedSettings'
import { useTestPhonePrompt } from '@/features/settings/domain/useTestPhonePrompt'
import { useMerchantLogo } from '@/features/settings/domain/useMerchantLogo'
import { useChangeRequestReadiness } from '@/features/settings/domain/useChangeRequestReadiness'
import { useAkeedMode } from '@/shared/hooks/useAkeedMode'
import { MessagePreviewCard } from './MessagePreviewCard'
import { StoreLogoField } from './StoreLogoField'
import { SettingsHelp } from './SettingsHelp'
import { ChangeRequestsCard } from './ChangeRequestsCard'
import { lockedPlanFor } from '@/features/settings/domain/planLock'
import { ThankYouMessagesCard } from './ThankYouMessagesCard'

/** Choice values that are not a template style. */
const AUTO_STYLE = 'auto'
const SAME_AS_FIRST = '__same_as_first__'
/** The language choices: by the customer's number, or one for everyone. */
const AUTO_LANGUAGE = 'auto'
const STORE_LANGUAGE = 'storefront'
const FIXED_LANGUAGE = '__fixed_language__'

interface MessageTabProps {
  model: EmbeddedSettingsModel
  data: SettingsResponse
  readOnly: boolean
}

export function MessageTab({ model, data, readOnly }: MessageTabProps) {
  const t = useTranslations('settings.embedded.message')
  const tLogo = useTranslations('settings.logo')
  const { shopify } = useAkeedMode()
  const logo = useMerchantLogo(data.branding, {
    onUploaded: () => shopify?.toast.show(tLogo('saved')),
    onRemoved: () => shopify?.toast.show(tLogo('removed')),
  })
  const values = model.values
  const changeRequestReadiness = useChangeRequestReadiness(
    values?.changeRequestsEnabled !== undefined
  )
  const styles = useMessageStyles({ data, values, update: model.update })
  const phonePrompt = useTestPhonePrompt({
    savedPhone: data.state.merchantWhatsappPhone ?? null,
    shopPhone: data.state.shopPhone ?? null,
    // The test is the message on the phone: it goes out in that language.
    sendTest: () => model.sendTest(styles?.previewLanguage),
    saveTestPhone: model.saveTestPhone,
  })
  if (!values || !styles) return null
  const {
    previewLanguage,
    variants,
    selectedVariant,
    message,
    offersAuto,
    isAuto,
    reminderVariants,
    selectedReminder,
  } = styles
  const previewLanguageName = t(`languageNames.${previewLanguage}`)

  const storeName = values.storeName.trim() || 'Akeed Store'
  const sample = {
    customer: PREVIEW_CUSTOMER_NAMES[previewLanguage],
    store: storeName,
    order: PREVIEW_ORDER_NUMBER,
    total: previewTotal(
      data.state.messageCurrency ?? data.state.shippingCurrency,
      previewLanguage
    ),
  }
  const styleIds = variants.map((variant) => variant.variant)
  const shownStyle = isAuto ? AUTO_STYLE : (selectedVariant ?? styleIds[0])
  const previewingLabel = shownStyle
    ? t('previewingLabel', {
        language: previewLanguageName,
        style: templateStyleLabel(t, shownStyle, previewLanguage, styleIds),
      })
    : t('previewingLanguage', { language: previewLanguageName })
  const reminderIds = reminderVariants?.map((variant) => variant.variant)
  const isAutoLanguage = values.defaultLanguage === AUTO_LANGUAGE
  const isStoreLanguage = values.defaultLanguage === STORE_LANGUAGE
  const isFixedLanguage = !isAutoLanguage && !isStoreLanguage
  // On automatic, the style cards edit the language being previewed.
  const languageHint = styles.canChoosePreviewLanguage
    ? t('styleForLanguage', { language: previewLanguageName })
    : undefined

  const storeNameError =
    model.errors.storeName === 'required'
      ? t('storeNameRequired')
      : model.errors.storeName === 'tooLong'
        ? t('storeNameTooLong', { max: STORE_NAME_MAX_LENGTH })
        : undefined

  const handleVariantChange = (variant: string) => {
    if (
      !styleOptions.some(
        (option) => option.value === variant && !option.disabled
      )
    )
      return
    if (variant === AUTO_STYLE) styles.chooseAuto()
    else styles.chooseVariant(variant)
  }

  const handleReminderChange = (variant: string) =>
    styles.chooseReminder(variant === SAME_AS_FIRST ? null : variant)

  const handleLanguageModeChange = (mode: string) => {
    if (mode === AUTO_LANGUAGE || mode === STORE_LANGUAGE)
      styles.chooseLanguage(mode)
    else if (!isFixedLanguage) styles.chooseFixedLanguage()
  }

  const styleValue = isAuto ? AUTO_STYLE : (selectedVariant ?? '')
  const styleOptions = [
    ...(offersAuto
      ? [
          {
            value: AUTO_STYLE,
            label: templateStyleLabel(t, AUTO_STYLE),
            disabled: false,
          },
        ]
      : []),
    ...variants.map((variant) => {
      const label = templateStyleLabel(
        t,
        variant.variant,
        previewLanguage,
        styleIds
      )
      return {
        value: variant.variant,
        label: variant.availability
          ? `${label} (${t(STYLE_LOCK_KEYS[variant.availability])})`
          : label,
        disabled: Boolean(variant.availability),
      }
    }),
  ]
  // Preserve an unset or unavailable saved value without selecting a different style.
  if (!styleOptions.some((option) => option.value === styleValue)) {
    styleOptions.unshift({
      value: styleValue,
      label: styleValue
        ? templateStyleLabel(t, styleValue, previewLanguage, styleIds)
        : t('styleHeading'),
      disabled: true,
    })
  }
  const lockedStyles = variants.filter((variant) => variant.availability)
  const styleHelp = lockedStyles.length ? (
    <BlockStack gap="300">
      {languageHint && <Text as="p">{languageHint}</Text>}
      {lockedStyles.map((variant) => (
        <BlockStack gap="100" key={variant.variant}>
          <Text as="p" fontWeight="semibold">
            {templateStyleLabel(t, variant.variant, previewLanguage, styleIds)}{' '}
            ({t(STYLE_LOCK_KEYS[variant.availability!])})
          </Text>
          <p dir={variant.message.direction} lang={previewLanguage}>
            {templateOpeningLine(variant.message, sample)}
          </p>
        </BlockStack>
      ))}
    </BlockStack>
  ) : (
    languageHint
  )

  return (
    <InlineGrid columns={{ xs: 1, md: ['twoThirds', 'oneThird'] }} gap="400">
      <BlockStack gap="400">
        <Card>
          <BlockStack gap="300">
            <Text as="h2" variant="headingMd">
              {t('identityHeading')}
            </Text>
            <BlockStack gap="100">
              <InlineStack gap="100" blockAlign="center">
                <label htmlFor={SETTINGS_FIELD_ID.storeName}>
                  {t('storeNameLabel')} <span aria-hidden="true">*</span>
                </label>
                <SettingsHelp
                  label={t('storeNameLabel')}
                  content={t('storeNameHelp', { name: storeName })}
                />
              </InlineStack>
              <TextField
                id={SETTINGS_FIELD_ID.storeName}
                label={t('storeNameLabel')}
                labelHidden
                value={values.storeName}
                onChange={(storeNameValue) =>
                  model.update({ storeName: storeNameValue })
                }
                autoComplete="organization"
                maxLength={STORE_NAME_MAX_LENGTH}
                requiredIndicator
                disabled={readOnly}
                error={storeNameError}
              />
            </BlockStack>
            <Divider />
            <fieldset style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
              <legend>{t('languageHeading')}</legend>
              <BlockStack gap="100">
                <InlineStack gap="100" blockAlign="center">
                  <RadioButton
                    id="message-language-auto"
                    name="message-language"
                    label={t('languageAuto')}
                    checked={isAutoLanguage}
                    disabled={readOnly}
                    onChange={() => handleLanguageModeChange(AUTO_LANGUAGE)}
                  />
                  <Badge tone="success">{t('recommended')}</Badge>
                  <SettingsHelp
                    label={t('languageAuto')}
                    content={t('languageAutoHelp')}
                  />
                </InlineStack>
                <InlineStack gap="100" blockAlign="center">
                  <RadioButton
                    id="message-language-storefront"
                    name="message-language"
                    label={t('languageStorefront')}
                    checked={isStoreLanguage}
                    disabled={readOnly}
                    onChange={() => handleLanguageModeChange(STORE_LANGUAGE)}
                  />
                  <SettingsHelp
                    label={t('languageStorefront')}
                    content={t('languageStorefrontHelp')}
                  />
                </InlineStack>
                <InlineStack gap="100" blockAlign="center">
                  <RadioButton
                    id="message-language-fixed"
                    name="message-language"
                    label={t('languageFixed')}
                    checked={isFixedLanguage}
                    disabled={readOnly}
                    onChange={() => handleLanguageModeChange(FIXED_LANGUAGE)}
                  />
                  <SettingsHelp
                    label={t('languageFixed')}
                    content={t('languageFixedHelp')}
                  />
                </InlineStack>
                {isFixedLanguage && (
                  <Select
                    label={t('languageFixedLabel')}
                    labelHidden
                    disabled={readOnly}
                    value={values.defaultLanguage}
                    onChange={(language) =>
                      styles.chooseLanguage(
                        language as IntegrationOnboardingLanguage
                      )
                    }
                    options={styles.languages.map(({ language, isLive }) => {
                      // A store already on the language keeps its choice.
                      const locked =
                        !isLive && values.defaultLanguage !== language
                      const name = t(`languageNames.${language}`)
                      return {
                        value: language,
                        disabled: locked,
                        label: locked
                          ? t('languageOptionLocked', {
                              language: name,
                              status: t('notEnabledYet'),
                            })
                          : name,
                      }
                    })}
                  />
                )}
              </BlockStack>
            </fieldset>
          </BlockStack>
        </Card>

        {logo.isAvailable && <StoreLogoField logo={logo} readOnly={readOnly} />}

        <Card>
          <BlockStack gap="300">
            <InlineStack gap="100" blockAlign="center">
              <Text as="h2" variant="headingMd">
                {t('styleHeading')}
              </Text>
              {styleHelp && (
                <SettingsHelp label={t('styleHeading')} content={styleHelp} />
              )}
            </InlineStack>
            {!styles.isLive && (
              <Text as="p" tone="subdued">
                {t(variants.length > 0 ? 'languageLockedNote' : 'stylesEmpty', {
                  language: previewLanguageName,
                })}
              </Text>
            )}
            {(variants.length > 0 || offersAuto) && (
              <Select
                label={t('styleHeading')}
                labelHidden
                disabled={readOnly}
                value={styleValue}
                onChange={handleVariantChange}
                options={styleOptions}
              />
            )}
          </BlockStack>
        </Card>

        {reminderVariants && (
          <Card>
            <BlockStack gap="300">
              <InlineStack gap="100" blockAlign="center">
                <Text as="h2" variant="headingMd">
                  {t('reminderHeading')}
                </Text>
                <SettingsHelp
                  label={t('reminderHeading')}
                  content={
                    languageHint
                      ? `${t('reminderHint')} ${languageHint}`
                      : t('reminderHint')
                  }
                />
              </InlineStack>
              <ChoiceList
                title={t('reminderHeading')}
                titleHidden
                disabled={readOnly}
                selected={[selectedReminder ?? SAME_AS_FIRST]}
                onChange={([variant]) => handleReminderChange(variant)}
                choices={[
                  {
                    value: SAME_AS_FIRST,
                    label: t('reminderSame'),
                  },
                  ...reminderVariants.map((variant) => ({
                    value: variant.variant,
                    label: templateStyleLabel(
                      t,
                      variant.variant,
                      previewLanguage,
                      reminderIds
                    ),
                    helpText: (
                      <span dir={variant.message.direction}>
                        {templateOpeningLine(variant.message, sample)}
                      </span>
                    ),
                  })),
                ]}
              />
            </BlockStack>
          </Card>
        )}
        <ThankYouMessagesCard
          acknowledgment={data.acknowledgment}
          checked={values.acknowledgmentEnabled}
          onChange={(acknowledgmentEnabled) =>
            model.update({ acknowledgmentEnabled })
          }
          readOnly={readOnly}
          language={previewLanguage}
          style={isAuto ? null : selectedVariant}
          sample={sample}
          automaticStyle={isAuto}
          lockedPlan={lockedPlanFor(data.planFeatures, 'thank_you')}
        />
        {values.changeRequestsEnabled !== undefined && (
          <ChangeRequestsCard
            checked={values.changeRequestsEnabled}
            ready={changeRequestReadiness?.ready === true}
            styleReady={styles.changeRequestAvailable}
            variants={changeRequestReadiness?.variants}
            mode={values.changeRequestMode}
            automaticAvailable={data.state.automaticOrderEditsAvailable}
            onModeChange={(changeRequestMode) =>
              model.update({
                changeRequestMode,
                changeRequestsEnabled: changeRequestMode !== 'off',
              })
            }
            onChange={(changeRequestsEnabled) =>
              model.update({ changeRequestsEnabled })
            }
            readOnly={readOnly}
          />
        )}
      </BlockStack>

      {/* Stays in view while the settings beside it scroll. */}
      <div>
        <div className="md:sticky md:top-4">
          <MessagePreviewCard
            language={previewLanguage}
            languageChoice={
              styles.canChoosePreviewLanguage
                ? {
                    languages: styles.languages.map(({ language }) => language),
                    onChange: styles.setPreviewLanguage,
                  }
                : undefined
            }
            message={message}
            sample={sample}
            previewingLabel={previewingLabel}
            note={isAuto ? t('autoStylePreviewNote') : undefined}
            testSendPhone={data.state.merchantWhatsappPhone ?? null}
            testSendLanguage={previewLanguage}
            isPreviewLive={styles.isLive}
            canSendTest={!readOnly}
            isDirty={model.isDirty}
            isSendingTest={model.isSendingTest}
            phonePrompt={phonePrompt}
            headerImage={
              logo.isAvailable && logo.branding.bannerUrl
                ? { src: logo.branding.bannerUrl, alt: tLogo('bannerAlt') }
                : undefined
            }
          />
        </div>
      </div>
    </InlineGrid>
  )
}

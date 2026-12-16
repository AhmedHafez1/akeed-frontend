'use client'

import {
  Badge,
  BlockStack,
  Card,
  Checkbox,
  Icon,
  InlineGrid,
  InlineStack,
  RadioButton,
  Text,
  Tooltip,
} from '@shopify/polaris'
import { ClockIcon } from '@shopify/polaris-icons'
import { useTranslations } from 'next-intl'
import { SettingsHelp } from './SettingsHelp'
import type { IntegrationOnboardingState } from '@/features/onboarding'

type ChangeRequestMode = NonNullable<
  IntegrationOnboardingState['changeRequestMode']
>

/**
 * "Request a change" in the embedded settings: a third button on future
 * confirmation messages, off by default. Shopify orders get a tag and a
 * warning, never a fulfillment hold.
 */
export function ChangeRequestsCard({
  checked,
  ready,
  styleReady = true,
  onChange,
  readOnly,
  variants,
  mode,
  automaticAvailable = false,
  onModeChange,
}: {
  checked: boolean
  ready: boolean
  /** The selected style has its change-request version. */
  styleReady?: boolean
  onChange: (checked: boolean) => void
  readOnly: boolean
  mode?: ChangeRequestMode
  automaticAvailable?: boolean
  onModeChange?: (mode: ChangeRequestMode) => void
  variants?: {
    ready: boolean
    reason: string | null
    branding_supported?: boolean
  }[]
}) {
  const t = useTranslations('settings.changeRequests')
  const blocked = (!ready || !styleReady) && !checked
  const styleBlocked = ready && !styleReady && !checked
  const templateNotice = variants?.some(
    (variant) =>
      variant.reason === 'change_image_twin_unavailable' ||
      variant.reason === 'logo_banner_unavailable'
  )
    ? t('brandingUnavailable')
    : t('notAvailableYet')
  if (mode !== undefined) {
    return (
      <Card>
        <BlockStack gap="300">
          <fieldset aria-labelledby="change-request-modes-heading">
            <BlockStack gap="200">
              <InlineStack gap="100" blockAlign="center">
                <div id="change-request-modes-heading">
                  <Text as="h2" variant="headingMd">
                    {t('heading')}
                  </Text>
                </div>
                <SettingsHelp label={t('heading')} content={t('info')} />
              </InlineStack>
              {(['off', 'manual', 'automatic'] as const).map((option) => (
                <RadioButton
                  key={option}
                  name="change-request-mode"
                  label={t(option)}
                  helpText={t(`${option}Description`)}
                  checked={mode === option}
                  disabled={
                    readOnly ||
                    (option !== 'off' &&
                      option !== mode &&
                      (!ready || !styleReady)) ||
                    (option === 'automatic' && !automaticAvailable)
                  }
                  onChange={() => onModeChange?.(option)}
                />
              ))}
            </BlockStack>
          </fieldset>
          {!automaticAvailable && (
            <Text as="p" variant="bodySm" tone="subdued">
              {t('automaticUnavailable')}
            </Text>
          )}
          {(!ready || !styleReady) && (
            <Text as="p" variant="bodySm" tone="caution">
              {ready ? t('styleUnavailable') : templateNotice}
            </Text>
          )}
          {variants?.some(
            (variant) => variant.branding_supported === false
          ) && (
            <Text as="p" variant="bodySm" tone="subdued">
              {t('ownNumberText')}
            </Text>
          )}
        </BlockStack>
      </Card>
    )
  }
  return (
    <Card>
      <BlockStack gap="300">
        <InlineStack align="space-between" blockAlign="center" gap="300">
          <InlineStack gap="100" blockAlign="center">
            <Text as="h2" variant="headingMd">
              {t('heading')}
            </Text>
            <SettingsHelp label={t('heading')} content={t('info')} />
          </InlineStack>
          <Badge tone={checked ? 'success' : undefined}>
            {t(checked ? 'on' : 'off')}
          </Badge>
        </InlineStack>
        <BlockStack gap="200">
          {styleBlocked ? (
            <Tooltip content={t('styleUnavailable')} preferredPosition="above">
              <Checkbox
                label={t('label')}
                checked={checked}
                disabled
                onChange={onChange}
                helpText={`${t('description')} ${t('noteAckPlan')}`}
              />
            </Tooltip>
          ) : (
            <Checkbox
              label={t('label')}
              checked={checked}
              disabled={readOnly || blocked}
              onChange={onChange}
              helpText={`${t('description')} ${t('noteAckPlan')}`}
            />
          )}
          {!ready && (
            <InlineGrid columns="20px 1fr" gap="100" alignItems="center">
              <Icon source={ClockIcon} tone="caution" />
              <Text as="p" variant="bodySm" tone="caution">
                {templateNotice}
              </Text>
            </InlineGrid>
          )}
        </BlockStack>
        {variants?.some((v) => v.branding_supported === false) && (
          <Text as="p" variant="bodySm" tone="subdued">
            {t('ownNumberText')}
          </Text>
        )}
      </BlockStack>
    </Card>
  )
}

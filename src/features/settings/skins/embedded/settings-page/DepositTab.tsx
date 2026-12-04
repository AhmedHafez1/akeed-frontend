'use client'

import type { ReactNode } from 'react'
import {
  Banner,
  BlockStack,
  Box,
  Card,
  Checkbox,
  ChoiceList,
  Divider,
  Icon,
  InlineGrid,
  InlineStack,
  Layout,
  Select,
  SkeletonBodyText,
  Text,
  TextField,
} from '@shopify/polaris'
import { AlertTriangleIcon } from '@shopify/polaris-icons'
import { useLocale, useTranslations } from 'next-intl'
import type { SettingsResponse } from '@/features/settings/api/settingsApi'
import {
  DEPOSIT_FIELD_ID,
  DEPOSIT_NOTE_MAX_LENGTH,
  DEPOSIT_OVERDUE_HOURS,
  type DepositFieldErrorCode,
  type DepositFormValues,
} from '@/features/settings/domain/depositSettings'
import type { SettingsFieldErrorCode } from '@/features/settings/domain/settingsForm'
import type { EmbeddedSettingsModel } from '@/features/settings/domain/useEmbeddedSettings'
import { useDepositPreview } from '@/features/settings/domain/useDepositPreview'
import { initialPreviewLanguage } from '@/features/settings/domain/useMessageStyles'
import { lockedPlanFor } from '@/features/settings/domain/planLock'
import { resolveSupportedLocale } from '@/shared/lib/locale'
import {
  getMessageLanguageDirection,
  getMessagePreviewTimestamp,
  isMessageLanguage,
  type MessageLanguage,
} from '@/shared/lib/messageLanguage'
import { formatMoneyParts } from '@/shared/lib/money'
import { WhatsAppPhonePreview } from '@/shared/ui/whatsapp'
import { PlanLockLine } from './PlanLock'

interface DepositTabProps {
  model: EmbeddedSettingsModel
  data: SettingsResponse
  readOnly: boolean
}

/** Tag names and links stay left to right inside Arabic and Urdu copy. */
const ltr = (chunks: ReactNode) => <bdi dir="ltr">{chunks}</bdi>

/** The message an error code shows; a percentage has its own wording. */
function errorKey(
  code: DepositFieldErrorCode | undefined,
  amountType: DepositFormValues['amountType']
): string | null {
  if (!code) return null
  if (code === 'depositAmountInvalid' && amountType === 'percent')
    return 'depositPercentInvalid'
  return code
}

/**
 * The deposit request on a phone, filled by the server from the unsaved
 * settings for a sample order. It keeps the last good preview while the
 * merchant types and says what is missing when the draft is incomplete.
 */
function DepositPreviewCard({
  form,
  language,
}: {
  form: DepositFormValues
  language: MessageLanguage
}) {
  const t = useTranslations('settings.embedded.deposit')
  const tPhone = useTranslations('onboarding.test.phone')
  const { preview, problem, isLoading } = useDepositPreview(form, language)
  const shownLanguage = preview?.language ?? language

  if (isLoading && !preview) return <SkeletonBodyText lines={6} />

  const lines = preview?.body.split('\n').filter((line) => line.trim()) ?? []
  return (
    <BlockStack gap="300">
      {problem && (
        <Text as="p" variant="bodySm" tone="caution">
          {t(problem === 'incomplete' ? 'previewIncomplete' : 'previewError')}
        </Text>
      )}
      <div
        className="mx-auto w-full max-w-85"
        role="img"
        aria-label={t('previewLabel')}
      >
        <WhatsAppPhonePreview
          senderName={tPhone('senderName')}
          senderStatus={tPhone('senderStatus')}
          avatarAlt=""
          dayLabel={tPhone('today')}
          paragraphs={
            lines.length === 0
              ? [
                  <span key="empty" className="opacity-70">
                    {t('previewEmpty')}
                  </span>,
                ]
              : lines.map((line, index) => (
                  <span key={index} dir="auto">
                    {line}
                  </span>
                ))
          }
          timeLabel={getMessagePreviewTimestamp(shownLanguage)}
          buttons={
            preview?.button
              ? [{ label: preview.button.label, tone: 'cancel', link: true }]
              : []
          }
          messageDir={getMessageLanguageDirection(shownLanguage)}
          messageLang={shownLanguage}
        />
      </div>
    </BlockStack>
  )
}

/**
 * Settings › Deposit (Shopify): ask confirmed COD orders for a deposit,
 * where customers pay, what happens to unpaid orders, how the accepted
 * deposit reaches the Shopify order, and the request on a phone. Shown only
 * where the backend sends the deposit settings; viewers see it disabled.
 */
export function DepositTab({ model, data, readOnly }: DepositTabProps) {
  const t = useTranslations('settings.embedded.deposit')
  const locale = resolveSupportedLocale(useLocale())
  const form = model.values?.deposit
  if (!form || !data.deposit) return null

  const lock = lockedPlanFor(data.planFeatures, 'deposits')
  const errors = model.errors
  const update = model.updateDeposit
  const currency = formatMoneyParts(0, data.deposit.currency, locale).currency
  const fieldError = (code: SettingsFieldErrorCode | undefined) => {
    const key = errorKey(
      code?.startsWith('deposit') ? (code as DepositFieldErrorCode) : undefined,
      form.amountType
    )
    return key ? <>{t.rich(`errors.${key}`, { ltr })}</> : undefined
  }
  const storeLanguage = isMessageLanguage(model.values?.defaultLanguage)
    ? (model.values?.defaultLanguage as MessageLanguage)
    : initialPreviewLanguage(data)
  const payeeError = fieldError(errors.depositPayee)
  const optional = (label: string) => (
    <>
      {label}{' '}
      <Text as="span" tone="subdued">
        ({t('optional')})
      </Text>
    </>
  )

  return (
    <Layout>
      <Layout.AnnotatedSection
        id="settings-deposit"
        title={t('mainTitle')}
        description={t('mainDescription')}
      >
        <Card>
          <BlockStack gap="300">
            <Checkbox
              id={DEPOSIT_FIELD_ID.depositOther}
              label={t('enableLabel')}
              helpText={lock ? <PlanLockLine planId={lock} /> : t('enableHelp')}
              checked={!lock && form.enabled}
              disabled={readOnly || lock !== null}
              error={fieldError(errors.depositOther)}
              onChange={(checked) => update({ enabled: checked })}
            />
            {!lock && (
              <InlineStack gap="200" blockAlign="start" wrap={false}>
                <span>
                  <Icon source={AlertTriangleIcon} tone="caution" />
                </span>
                <Text as="p" variant="bodyMd" fontWeight="medium">
                  {t('safety')}
                </Text>
              </InlineStack>
            )}
          </BlockStack>
        </Card>
      </Layout.AnnotatedSection>

      {form.enabled && !lock && (
        <>
          <Layout.AnnotatedSection
            id="settings-deposit-amount"
            title={t('amountTitle')}
            description={t('amountDescription')}
          >
            <Card>
              <BlockStack gap="400">
                <ChoiceList
                  name="settings-deposit-amount-type"
                  title={t('amountTitle')}
                  titleHidden
                  choices={[
                    { label: t('fixed'), value: 'fixed' },
                    { label: t('percent'), value: 'percent' },
                  ]}
                  selected={[form.amountType]}
                  disabled={readOnly}
                  onChange={([value]) =>
                    update({
                      amountType: value === 'percent' ? 'percent' : 'fixed',
                      // 10 means EGP 10 or 10%: a new type starts empty.
                      amountValue: '',
                    })
                  }
                />
                <InlineGrid columns={{ xs: 1, sm: 2 }} gap="300">
                  <TextField
                    id={DEPOSIT_FIELD_ID.depositAmount}
                    label={
                      form.amountType === 'percent'
                        ? t('percentLabel')
                        : t('amountLabel')
                    }
                    value={form.amountValue}
                    suffix={form.amountType === 'percent' ? '%' : currency}
                    inputMode="decimal"
                    error={fieldError(errors.depositAmount)}
                    disabled={readOnly}
                    autoComplete="off"
                    onChange={(value) => update({ amountValue: value })}
                  />
                  <TextField
                    id={DEPOSIT_FIELD_ID.depositMinimum}
                    label={optional(t('minimumLabel'))}
                    value={form.minimumOrderTotal}
                    suffix={currency}
                    inputMode="decimal"
                    error={fieldError(errors.depositMinimum)}
                    disabled={readOnly}
                    autoComplete="off"
                    onChange={(value) => update({ minimumOrderTotal: value })}
                  />
                </InlineGrid>
              </BlockStack>
            </Card>
          </Layout.AnnotatedSection>

          <Layout.AnnotatedSection
            id="settings-deposit-payee"
            title={t('payTitle')}
            description={payeeError ? undefined : t('payDescription')}
          >
            <Card>
              <BlockStack gap="300">
                {payeeError && (
                  <Banner tone="critical">
                    <p>{payeeError}</p>
                  </Banner>
                )}
                <TextField
                  id={DEPOSIT_FIELD_ID.depositHolder}
                  label={t('holderLabel')}
                  value={form.accountHolderName}
                  error={fieldError(errors.depositHolder)}
                  disabled={readOnly}
                  autoComplete="off"
                  onChange={(value) => update({ accountHolderName: value })}
                />
                <TextField
                  id={DEPOSIT_FIELD_ID.depositInstapay}
                  label={t('instapayLabel')}
                  value={form.instapayUrl}
                  type="url"
                  helpText={
                    errors.depositInstapay ? undefined : t('instapayHelp')
                  }
                  error={fieldError(errors.depositInstapay)}
                  disabled={readOnly}
                  autoComplete="off"
                  onChange={(value) => update({ instapayUrl: value })}
                />
                <TextField
                  id={DEPOSIT_FIELD_ID.depositWallet}
                  label={t('walletLabel')}
                  value={form.walletNumber}
                  type="tel"
                  error={fieldError(errors.depositWallet)}
                  disabled={readOnly}
                  autoComplete="off"
                  onChange={(value) => update({ walletNumber: value })}
                />
                <TextField
                  id={DEPOSIT_FIELD_ID.depositNote}
                  label={optional(t('noteLabel'))}
                  value={form.note}
                  multiline={2}
                  maxLength={DEPOSIT_NOTE_MAX_LENGTH}
                  showCharacterCount
                  error={fieldError(errors.depositNote)}
                  disabled={readOnly}
                  autoComplete="off"
                  onChange={(value) => update({ note: value })}
                />
              </BlockStack>
            </Card>
          </Layout.AnnotatedSection>

          <Layout.AnnotatedSection
            id="settings-deposit-unpaid"
            title={t('unpaidTitle')}
            description={
              t.rich('unpaidDescription', { ltr }) as unknown as string
            }
          >
            <Card>
              <BlockStack gap="300">
                <Select
                  label={t('deadlineLabel')}
                  options={DEPOSIT_OVERDUE_HOURS.map((hours) => ({
                    label: t('hours', { count: hours }),
                    value: String(hours),
                  }))}
                  value={String(form.overdueHours)}
                  disabled={readOnly}
                  onChange={(value) =>
                    update({
                      overdueHours:
                        DEPOSIT_OVERDUE_HOURS.find(
                          (hours) => String(hours) === value
                        ) ?? form.overdueHours,
                    })
                  }
                />
                <Checkbox
                  label={t('autoCancelLabel')}
                  checked={form.autoCancelUnpaid}
                  disabled={readOnly}
                  onChange={(checked) => update({ autoCancelUnpaid: checked })}
                />
                {form.autoCancelUnpaid && (
                  <Box paddingInlineStart="600">
                    <BlockStack gap="100">
                      <Checkbox
                        label={t('restockLabel')}
                        checked={form.autoCancelRestock}
                        disabled={readOnly}
                        onChange={(checked) =>
                          update({ autoCancelRestock: checked })
                        }
                      />
                      <Checkbox
                        label={t('notifyLabel')}
                        checked={form.autoCancelNotifyCustomer}
                        disabled={readOnly}
                        onChange={(checked) =>
                          update({ autoCancelNotifyCustomer: checked })
                        }
                      />
                    </BlockStack>
                  </Box>
                )}
              </BlockStack>
            </Card>
          </Layout.AnnotatedSection>

          <Layout.AnnotatedSection
            id="settings-deposit-after"
            title={t('afterTitle')}
            description={
              t.rich('afterDescription', { ltr }) as unknown as string
            }
          >
            <Card>
              <BlockStack gap="300">
                <Checkbox
                  label={t.rich('discountLabel', { ltr })}
                  helpText={
                    form.discountOrder
                      ? t('discountOn')
                      : t.rich('discountOff', { ltr })
                  }
                  checked={form.discountOrder}
                  disabled={readOnly}
                  onChange={(checked) => update({ discountOrder: checked })}
                />
                <Divider />
                <Checkbox
                  label={t('repliesLabel')}
                  helpText={t('repliesHelp')}
                  checked={form.sendReplies}
                  disabled={readOnly}
                  onChange={(checked) => update({ sendReplies: checked })}
                />
              </BlockStack>
            </Card>
          </Layout.AnnotatedSection>
        </>
      )}

      <Layout.AnnotatedSection
        id="settings-deposit-preview"
        title={t('previewTitle')}
        description={t('previewDescription')}
      >
        <Card>
          <BlockStack gap="300">
            <DepositPreviewCard form={form} language={storeLanguage} />
            <Text as="p" variant="bodySm" tone="subdued">
              {t('billingLine')}
            </Text>
          </BlockStack>
        </Card>
      </Layout.AnnotatedSection>
    </Layout>
  )
}

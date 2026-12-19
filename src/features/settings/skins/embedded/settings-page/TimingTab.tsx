'use client'

import { useMemo } from 'react'
import {
  BlockStack,
  Box,
  Button,
  Card,
  Checkbox,
  Divider,
  InlineGrid,
  InlineStack,
  Layout,
  RadioButton,
  Select,
  Text,
} from '@shopify/polaris'
import { useTranslations } from 'next-intl'
import type { SettingsResponse } from '@/features/settings/api/settingsApi'
import { buildAutomationTimeline } from '@/features/settings/domain/automationTimeline'
import {
  ESCALATION_PRESET_HOURS,
  hourPresetOptions,
  REMINDER_PRESET_HOURS,
  sendDelayFieldsFor,
  sendDelayOptions,
} from '@/features/settings/domain/delayPresets'
import { quietTimeValues } from '@/features/settings/domain/quietHours'
import {
  escalationMinutesFromForm,
  escalationTogglePatch,
  resolvedSendDelayMinutes,
  SETTINGS_FIELD_ID,
  timelineInputFromForm,
} from '@/features/settings/domain/settingsForm'
import { buildTimezoneOptions } from '@/features/settings/domain/timezoneOptions'
import type { EmbeddedSettingsModel } from '@/features/settings/domain/useEmbeddedSettings'
import {
  formatDuration,
  formatQuietTime,
  formatShortDuration,
} from '@/features/settings/skins/shared/settingsFormatters'
import { lockedPlanFor } from '@/features/settings/domain/planLock'
import { AutomationTimelineCard } from './AutomationTimelineCard'
import { PlanLockLine } from './PlanLock'
import { SegmentedButtons } from './SegmentedButtons'
import { SettingsHelp } from './SettingsHelp'

interface TimingTabProps {
  model: EmbeddedSettingsModel
  data: SettingsResponse
  readOnly: boolean
  /** Opens the Message tab, where the message is previewed. */
  onPreviewMessage: () => void
}

export function TimingTab({
  model,
  data,
  readOnly,
  onPreviewMessage,
}: TimingTabProps) {
  const t = useTranslations('settings.embedded.timing')
  const tCancellation = useTranslations('customerCancellation')
  const tSettings = useTranslations('settings')
  const values = model.values
  const shopTimezone = data.state.shopTimezone ?? null

  const timezoneOptions = useMemo(
    () =>
      buildTimezoneOptions({
        shopTimezone,
        currentTimezone: values?.timezone,
        curatedLabel: (zone) =>
          tSettings(`automation.timezones.${zone.replaceAll('/', '_')}`),
        storeTimeLabel: (zone) => t('storeTime', { zone }),
      }),
    [shopTimezone, t, tSettings, values?.timezone]
  )

  if (!values) return null

  const reminderLock = lockedPlanFor(data.planFeatures, 'reminder')
  const followUpEnabled = !reminderLock && values.followUpEnabled
  // The saved no-reply deadline is measured from the first message, even if
  // the plan skips a reminder that remains enabled in the saved settings.
  const escalationOffset =
    reminderLock && values.followUpEnabled ? values.followUpDelayMinutes : 0
  const timeline = buildAutomationTimeline(
    timelineInputFromForm({
      ...values,
      followUpEnabled,
      escalationGapMinutes: values.escalationGapMinutes + escalationOffset,
    })
  )

  const sendDelayMinutes = resolvedSendDelayMinutes(values)
  const sendChoices = sendDelayOptions(sendDelayMinutes).map((option) => ({
    value: option.minutes,
    label:
      option.minutes === 0
        ? t('sendPresets.now')
        : formatShortDuration(t, option.minutes),
  }))

  const hourOptions = (
    presets: readonly number[],
    currentMinutes: number,
    offset = 0
  ) =>
    hourPresetOptions(presets, currentMinutes).map((option) => ({
      value: option.minutes,
      label: formatShortDuration(t, option.minutes + offset),
    }))

  const timeOptions = quietTimeValues(
    values.quietHoursStart,
    values.quietHoursEnd
  ).map((value) => ({ value, label: formatQuietTime(t, value) }))

  const quietHoursError = model.errors.quietHours
    ? t(`quietErrors.${model.errors.quietHours}`)
    : undefined
  const timezoneError = model.errors.timezone
    ? t('quietErrors.unsupportedTimezone')
    : undefined

  return (
    <Layout>
      <Layout.Section>
        <AutomationTimelineCard timeline={timeline} />
      </Layout.Section>

      <Layout.AnnotatedSection
        id="settings-auto-confirm"
        title={t('autoHeading')}
        description={t('autoDescription')}
      >
        <Card>
          <BlockStack gap="400">
            <Checkbox
              label={t('autoLabel')}
              helpText={t('autoHelp')}
              checked={values.isAutoVerifyEnabled}
              disabled={readOnly}
              onChange={(checked) =>
                model.update({ isAutoVerifyEnabled: checked })
              }
            />
            {values.isAutoVerifyEnabled && (
              <Box paddingInlineStart="800">
                <BlockStack gap="200">
                  <InlineStack align="space-between" blockAlign="center">
                    <Text as="p" fontWeight="medium">
                      {t('sendTimeLabel')}
                    </Text>
                    <Button variant="plain" onClick={onPreviewMessage}>
                      {t('previewMessage')}
                    </Button>
                  </InlineStack>
                  <InlineStack gap="200" blockAlign="center">
                    <SegmentedButtons
                      label={t('sendTimeLabel')}
                      options={sendChoices}
                      value={sendDelayMinutes}
                      disabled={readOnly}
                      onChange={(minutes) =>
                        model.update(sendDelayFieldsFor(minutes))
                      }
                    />
                    <Text as="span" tone="subdued">
                      {t('fromOrder')}
                    </Text>
                  </InlineStack>
                </BlockStack>
              </Box>
            )}
          </BlockStack>
        </Card>
      </Layout.AnnotatedSection>

      <Layout.AnnotatedSection
        id="settings-follow-up"
        title={t('followHeading')}
        description={t('followDescription')}
      >
        <Card padding="0">
          <Box padding="400">
            <BlockStack gap="300">
              <Checkbox
                label={t('reminderLabel')}
                helpText={
                  reminderLock ? (
                    <PlanLockLine planId={reminderLock} />
                  ) : undefined
                }
                checked={followUpEnabled}
                disabled={readOnly || reminderLock !== null}
                onChange={(checked) =>
                  model.update({ followUpEnabled: checked })
                }
              />
              {followUpEnabled && (
                <Box paddingInlineStart="800">
                  <BlockStack gap="200">
                    <InlineStack gap="200" blockAlign="center">
                      <Text as="span">{t('after')}</Text>
                      <SegmentedButtons
                        label={t('reminderGroup')}
                        options={hourOptions(
                          REMINDER_PRESET_HOURS,
                          values.followUpDelayMinutes
                        )}
                        value={values.followUpDelayMinutes}
                        disabled={readOnly}
                        onChange={(minutes) =>
                          model.update({ followUpDelayMinutes: minutes })
                        }
                      />
                      <Text as="span" tone="subdued">
                        {t('fromFirstMessage')}
                      </Text>
                    </InlineStack>
                    <Text as="p" tone="subdued">
                      {t('reminderCounts')}
                    </Text>
                  </BlockStack>
                </Box>
              )}
            </BlockStack>
          </Box>
          <Divider />
          <Box padding="400">
            <BlockStack gap="300">
              <Checkbox
                label={t('alertLabel')}
                helpText={t('alertHelp')}
                checked={values.escalationEnabled}
                disabled={readOnly}
                onChange={(checked) =>
                  model.update(escalationTogglePatch(checked))
                }
              />
              {values.escalationEnabled && (
                <Box paddingInlineStart="800">
                  <InlineStack gap="200" blockAlign="center">
                    <Text as="span">{t('after')}</Text>
                    <SegmentedButtons
                      label={t('alertGroup')}
                      options={hourOptions(
                        ESCALATION_PRESET_HOURS,
                        values.escalationGapMinutes,
                        escalationOffset
                      )}
                      value={values.escalationGapMinutes}
                      disabled={readOnly}
                      onChange={(minutes) =>
                        model.update({ escalationGapMinutes: minutes })
                      }
                    />
                    <Text as="span" tone="subdued">
                      {followUpEnabled
                        ? t('fromReminder')
                        : t('fromFirstMessage')}
                    </Text>
                  </InlineStack>
                </Box>
              )}
            </BlockStack>
          </Box>
        </Card>
      </Layout.AnnotatedSection>

      {values.customerCancellationMode !== undefined && (
        <Layout.AnnotatedSection
          id="settings-customer-cancellation"
          title={tCancellation('heading')}
          description={tCancellation('help')}
        >
          <Card>
            <fieldset style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
              <legend>
                <Text as="span" visuallyHidden>
                  {tCancellation('heading')}
                </Text>
              </legend>
              <BlockStack gap="200">
                <RadioButton
                  id="settings-customer-cancellation-tag"
                  name="customerCancellationMode"
                  label={tCancellation('choices.tag_order')}
                  checked={values.customerCancellationMode === 'tag_order'}
                  disabled={readOnly}
                  onChange={() =>
                    model.update({ customerCancellationMode: 'tag_order' })
                  }
                />
                <RadioButton
                  id="settings-customer-cancellation-shopify"
                  name="customerCancellationMode"
                  label={tCancellation('choices.cancel_in_shopify')}
                  checked={
                    values.customerCancellationMode === 'cancel_in_shopify'
                  }
                  disabled={readOnly}
                  onChange={() =>
                    model.update({
                      customerCancellationMode: 'cancel_in_shopify',
                    })
                  }
                />
              </BlockStack>
            </fieldset>
          </Card>
        </Layout.AnnotatedSection>
      )}

      <Layout.AnnotatedSection
        id="settings-auto-cancel-section"
        title={t('autoCancel.heading')}
        description={t('autoCancel.description')}
      >
        <Card>
          <BlockStack gap="300">
            <Checkbox
              id={SETTINGS_FIELD_ID.autoCancel}
              label={t('autoCancel.label')}
              helpText={
                values.escalationEnabled
                  ? undefined
                  : t('autoCancel.requiresEscalation')
              }
              checked={values.autoCancelEnabled}
              disabled={readOnly || !values.escalationEnabled}
              error={
                model.errors.autoCancel
                  ? t('autoCancel.requiresEscalation')
                  : undefined
              }
              onChange={(checked) =>
                model.update({ autoCancelEnabled: checked })
              }
            />
            {values.autoCancelEnabled && (
              <Box paddingInlineStart="800">
                <BlockStack gap="200">
                  <Text as="p">
                    {t('autoCancel.deadline', {
                      duration: formatDuration(
                        t,
                        escalationMinutesFromForm(values)
                      ),
                    })}
                  </Text>
                  <Checkbox
                    label={t('autoCancel.restockLabel')}
                    checked={values.autoCancelRestock}
                    disabled={readOnly}
                    onChange={(checked) =>
                      model.update({ autoCancelRestock: checked })
                    }
                  />
                  <Checkbox
                    label={t('autoCancel.notifyLabel')}
                    checked={values.autoCancelNotifyCustomer}
                    disabled={readOnly}
                    onChange={(checked) =>
                      model.update({ autoCancelNotifyCustomer: checked })
                    }
                  />
                </BlockStack>
              </Box>
            )}
          </BlockStack>
        </Card>
      </Layout.AnnotatedSection>

      <Layout.AnnotatedSection
        id="settings-quiet-hours"
        title={t('quietHeading')}
        description={t('quietDescription')}
      >
        <Card>
          <BlockStack gap="400">
            <Checkbox
              label={t('quietLabel')}
              helpText={values.quietHoursEnabled ? undefined : t('quietOff')}
              checked={values.quietHoursEnabled}
              disabled={readOnly}
              onChange={model.setQuietHoursEnabled}
            />
            {values.quietHoursEnabled && (
              <InlineGrid columns={{ xs: 1, md: 3 }} gap="400">
                <Select
                  id={SETTINGS_FIELD_ID.quietHours}
                  label={t('quietFrom')}
                  options={timeOptions}
                  value={values.quietHoursStart}
                  disabled={readOnly}
                  error={quietHoursError}
                  onChange={(value) => model.update({ quietHoursStart: value })}
                />
                <Select
                  label={t('quietTo')}
                  options={timeOptions}
                  value={values.quietHoursEnd}
                  disabled={readOnly}
                  error={Boolean(quietHoursError)}
                  onChange={(value) => model.update({ quietHoursEnd: value })}
                />
                <Select
                  id={SETTINGS_FIELD_ID.timezone}
                  label={t('timezoneLabel')}
                  options={timezoneOptions}
                  value={values.timezone}
                  disabled={readOnly}
                  error={timezoneError}
                  onChange={(value) => model.update({ timezone: value })}
                />
              </InlineGrid>
            )}
          </BlockStack>
        </Card>
      </Layout.AnnotatedSection>

      {values.holdRiskyOrders !== undefined && (
        <Layout.AnnotatedSection
          id="settings-risky-customers"
          title={t('riskyHeading')}
        >
          <Card>
            <InlineStack gap="100" blockAlign="center" wrap={false}>
              <Checkbox
                label={t('riskyLabel')}
                checked={values.holdRiskyOrders}
                disabled={readOnly}
                onChange={(checked) =>
                  model.update({ holdRiskyOrders: checked })
                }
              />
              <SettingsHelp label={t('riskyLabel')} content={t('riskyHelp')} />
            </InlineStack>
          </Card>
        </Layout.AnnotatedSection>
      )}
    </Layout>
  )
}

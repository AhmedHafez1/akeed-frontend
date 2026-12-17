import {
  Badge,
  BlockStack,
  Button,
  Card,
  Form,
  InlineStack,
  Text,
  TextField,
} from '@shopify/polaris'
import { useAkeedMode } from '@/shared/hooks/useAkeedMode'
import { useMoneySaved } from '../../../../domain/useMoneySaved'
import type { MoneySaved } from '../../../../model/dashboard.model'

/**
 * What the orders canceled through Akeed saved the store. The cost field
 * opens inside the card: a Polaris popover would walk into the Shopify admin
 * frame (see NeedsActionRowActions).
 */
export function MoneySavedCard({
  savings,
  canEdit,
}: {
  savings: MoneySaved
  canEdit: boolean
}) {
  const { shopify } = useAkeedMode()
  const card = useMoneySaved({
    savings,
    canEdit,
    onSaved: (message) => shopify?.toast.show(message),
  })
  const { editor } = card

  return (
    <Card>
      <BlockStack gap="200">
        <Text as="h2" variant="bodyMd" tone="subdued">
          {card.title}
        </Text>
        <Text
          as="p"
          variant="heading2xl"
          tone={card.hasAmount ? undefined : 'subdued'}
        >
          <bdi dir={card.hasAmount ? 'ltr' : undefined}>{card.value}</bdi>
        </Text>
        {(card.detail || card.estimate || card.action) && !editor.isOpen && (
          <InlineStack gap="150" blockAlign="center">
            {card.detail && (
              <Text as="span" variant="bodySm" tone="subdued">
                {typeof card.detail === 'string' ? (
                  card.detail
                ) : (
                  <>
                    <bdi>{card.detail.orders}</bdi> ×{' '}
                    <bdi dir="ltr">{card.detail.cost}</bdi>
                  </>
                )}
              </Text>
            )}
            {card.estimate && <Badge>{card.estimate}</Badge>}
            {card.action && (
              <Button
                variant={card.hasAmount ? 'plain' : 'secondary'}
                size={card.hasAmount ? 'slim' : 'medium'}
                accessibilityLabel={card.action.ariaLabel}
                onClick={editor.open}
              >
                {card.action.label}
              </Button>
            )}
          </InlineStack>
        )}
        {editor.isOpen && (
          <Form onSubmit={editor.save}>
            <BlockStack gap="200">
              <TextField
                label={editor.labels.field}
                helpText={editor.labels.hint}
                prefix={editor.currency}
                value={editor.draft}
                onChange={editor.setDraft}
                inputMode="decimal"
                autoComplete="off"
                autoFocus
                selectTextOnFocus
                error={editor.error ?? undefined}
                disabled={editor.isSaving}
              />
              <InlineStack gap="200" align="end">
                <Button onClick={editor.close}>{editor.labels.cancel}</Button>
                <Button variant="primary" submit loading={editor.isSaving}>
                  {editor.labels.save}
                </Button>
              </InlineStack>
            </BlockStack>
          </Form>
        )}
      </BlockStack>
    </Card>
  )
}

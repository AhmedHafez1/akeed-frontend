---
title: Order Confirmation
description: Learn how Akeed confirms COD orders on WhatsApp and how to act on each status in your daily shipping workflow.
order: 7
slug: order-confirmation
---

## Overview

Akeed helps you confirm cash-on-delivery (COD) orders before shipping.

When a new eligible COD order is created, Akeed sends a WhatsApp confirmation message to the customer, waits for a response, then updates the order status in your dashboard.

This gives your team a clear “ship” or “hold” signal.

Orders can come from Shopify, from an order you add by hand, or from a file you import. After the first message, they all follow the same flow. See [Using Akeed Without Shopify](/docs/standalone-platform) and [Bulk Order Import](/docs/bulk-order-import).

## Why It Matters

COD operations usually lose money in two places:

- Orders shipped before customer intent is verified.
- Orders that fail delivery because the customer does not respond.

Order confirmation helps reduce both.

## How the Flow Works

1. Akeed checks if the order qualifies for COD confirmation.
2. Akeed sends a WhatsApp confirmation message.
3. The customer confirms, cancels, or does not reply.
4. Akeed updates status and reflects it in dashboard views.
5. Follow-up and escalation rules apply based on your settings.
6. On a connected store, Akeed records the answer on the order: a tag on Shopify, a status on EasyOrders, a note or a cancelled status on WooCommerce.

> [!INFO]
> Akeed’s main confirmation workflow is for COD orders.

## Statuses and What You Should Do

| Status | Meaning | Recommended Action |
| --- | --- | --- |
| Awaiting start | Imported from a file and held. No message has been sent yet. | Start confirmation from the import screen, or upload the file again if the 24-hour window passed. |
| Pending | Verification exists but first message has not been sent yet. | Wait briefly, then review delay settings if it stays pending too long. |
| Sent | Message was sent successfully. | Wait for customer response. |
| Delivered | WhatsApp reports delivery. | Keep monitoring for response. |
| Read | Customer opened the message. | Keep monitoring or rely on follow-up automation. |
| Confirmed | Customer confirmed the order. | Prioritize for fulfillment. |
| Canceled | Customer canceled (or merchant canceled after no reply). | Do not ship. |
| No reply | No response within your configured escalation window. | Review quickly and follow your cancellation policy. |
| WhatsApp undeliverable | WhatsApp couldn’t deliver the message to the customer’s number. Akeed sends no reminder and counts no usage for it. | Call the customer, then confirm or cancel the order by hand. |
| Waiting to send | Your plan’s confirmations or your balance ran out, so the message wasn’t sent. Nothing is charged for it. | Upgrade or top up. Akeed then sends it automatically. |
| Failed | Send failed or was blocked. | Check phone quality, plan usage or balance, and settings. |
| Possible duplicate | The customer placed another order with the same phone and total in the last 24 hours. Akeed held this one: nothing was sent or charged. | Check it against the earlier order, then send the confirmation or cancel the order. |
| Risky customer | The customer has the Risky badge and your store holds their orders. Akeed held this one: nothing was sent or charged. | Send the confirmation, ask for a deposit (Shopify) or cancel the order. |

## Practical Merchant Workflow

### 1) Ship confirmed orders first

Use confirmed status as your safest fulfillment queue.

### 2) Review no-reply orders daily

Do not let no-reply orders pile up. Decide whether to retry or cancel based on your SOP.

### 3) Track failed sends

A failed send is an operational signal, not just a dashboard number.

## Common Mistakes

| Mistake | Better Approach |
| --- | --- |
| Shipping all COD orders without waiting for status | Make “confirmed first” your default rule. |
| Ignoring no-reply orders for days | Add a daily no-reply review routine. |
| Turning off automation with no fallback process | Assign manual ownership before disabling automation. |
| Treating “delivered” as “confirmed” | Only “confirmed” should drive ship decisions. |

## Troubleshooting

### Too many no-reply orders

- Reduce initial send delay.
- Enable follow-up reminders.
- Check that message timing matches customer activity hours.

### Orders stay pending too long

- Review send delay configuration.
- Confirm auto-verification is enabled.
- Confirm orders are actually COD-eligible.

### Failed confirmations increase

- Verify phone number quality and country code formatting.
- Check current plan usage or balance.
- Send a test confirmation to a known-valid number.

## FAQ

### Does Akeed auto-cancel all unconfirmed orders?

Only if you turn on **Cancel unanswered orders automatically** in Settings, and then only orders that reached No Reply after every message was delivered and the customer neither confirmed nor canceled. Otherwise no-reply orders wait for you. See [Automation Rules](/docs/automation-rules).

### Can customers still reply after no-reply status?

Yes, at any time. Akeed ignores a message it can’t read as a confirm or a cancel. If Akeed already canceled the order and the customer then confirms, the order shows **Confirmed after cancel** and moves to **Needs action**. Contact the customer with **WhatsApp them** or by phone. The order stays canceled until you change it in your store.

### Is “delivered” enough to ship?

No. Delivered only means the message reached the customer. Use **Confirmed** for shipping confidence.

### What if WhatsApp can’t deliver to the customer’s number?

WhatsApp tells Akeed the message can’t be delivered, and the order moves to **WhatsApp undeliverable**. You find it under the **WhatsApp undeliverable** tab and in **Needs action**. Akeed cancels the reminder, does not count the message in your usage, and on Shopify tags the order `Akeed: WhatsApp Undeliverable`. Call the customer, then confirm or cancel the order by hand.

WhatsApp gives the same answer for three reasons and doesn’t say which one applies: the number isn’t on WhatsApp, the customer hasn’t accepted WhatsApp’s latest terms, or their WhatsApp app is out of date. So a customer you can reach on WhatsApp yourself can still end up here. Ask them to update WhatsApp and accept its terms (WhatsApp shows the prompt under Settings, then Help). Messages for their next orders can then reach them.

### What happens when my plan or balance runs out?

New orders are still taken in, but their messages wait with the status **Waiting to send**, and a red banner on the dashboard shows how many are waiting and what you can do. Nothing is charged for them. Once you upgrade, top up, or your plan’s allowance renews, Akeed sends them automatically, oldest first, keeping your send delay and quiet hours. An order that waits more than 24 hours is not sent on its own: it moves to **Needs action**, where you can confirm, cancel or retry it.

On a paid Shopify plan, the banner also offers **Renew {plan} now**, named after your plan (for example **Renew Basic now**). You approve your current plan again in Shopify, and a new 30-day period starts right away with the full allowance, so the waiting orders go out. Messages left in the old period don’t carry over. The same button is on your current plan in **Settings → Plan**.

### What is a possible duplicate?

When a new order has the same phone number and the same total as another order in your store from the last 24 hours, Akeed holds it as **Possible duplicate** instead of messaging the customer twice. Nothing is sent or charged. You find it in **Needs action**, with the earlier order’s number beside it. Choose **Send confirmation** to send it as usual, or **Cancel order** to cancel it. It stays held until you choose. Orders from a file import are not held, because the import already shows possible duplicates before you send.

### What can I do with a Risky customer’s order?

Before its message is sent, open the order’s **⋯** menu. **Hold** keeps it in **Needs your action** as **Risky customer**: nothing is sent or charged until you choose. On Shopify, **Ask for deposit** asks the customer for a deposit when they confirm. To hold every new order from a Risky customer, turn on **Hold orders from Risky customers** in **Settings › Timing & follow-up**. A held order waits until you choose **Send confirmation**, **Ask for deposit** or **Cancel order**. Akeed never cancels an order because of the badge alone. Orders you send yourself and test orders are not held.

### Where do I tune timing and follow-up?

Go to your settings automation section.

See also: [Automation Rules](/docs/automation-rules)

## Email for change requests

When change requests are enabled and a customer requests a change, the request stays in Needs your action even if your WhatsApp allowance is zero or a notification fails. Akeed schedules one initial email to your existing notification address, falling back to the account owner. The email identifies the store, order, source and request time and links to the order in your authenticated dashboard. It does not use WhatsApp allowance. There are no reminder emails or merchant WhatsApp alerts.

Shopify receives the Akeed: Change Requested tag while the request is open. Resolution or a successful updated confirmation clears that marker; unrelated tags are preserved. The tag is a warning, not a fulfillment hold. WooCommerce and EasyOrders keep their existing synchronization settings and supported outcome mappings; standalone orders have the same Akeed request workflow without an external store update. If an email or store update fails, review the warning and keep handling the request in Akeed.

## Customer messages

In Order confirmations, select Messages to find unread messages from any order date. The number on each order counts all messages. Green means some are unread. Open it to see the customer’s text messages. A message goes to the customer’s latest order unless they reply to an earlier order’s message. Closing the viewer marks visible messages as read for the whole store. Reply on WhatsApp opens your own account. Review the draft before sending.

Owners and admins can also reply from the viewer within 24 hours of the customer’s last message. The reply goes from the number the customer wrote to, and from Akeed’s number it starts with your store name. Each reply costs one message: on standalone EGP 1 from Akeed’s number and EGP 0.50 from your own number. A reply that WhatsApp refuses is not charged. Sending a reply marks the order’s messages as read. After 24 hours, use Reply on WhatsApp.

## Customer history

Order confirmations show a High risk or Trusted badge next to a customer whose past orders show a clear pattern. High risk means the customer has two or more finished orders and left at least as many of them canceled or unanswered as they confirmed. Trusted means they confirmed two or more orders and are not high risk. New customers, and customers whose earlier orders have no result yet, show no badge.

Open an order to see the details: how many of the customer's other orders they confirmed, canceled or left unanswered. When the customer has two or more orders at other Akeed stores, those count too, and the details say how many other stores are included. You see only these totals, never the other stores' names, products or amounts. Test orders are not counted. Customers are matched by phone number.

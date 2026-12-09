---
title: WhatsApp Templates
description: Choose the right confirmation message style and language so customers reply faster and with less confusion.
order: 9
slug: whatsapp-templates
---

## Overview

Your WhatsApp template is the customer-facing voice of your confirmation flow.

A clear template improves response speed, reduces confusion, and helps customers confirm or cancel quickly.

## Why Template Quality Matters

Customers decide in seconds whether to respond.

If your message is unclear, too long, or in the wrong language, replies drop.

Good templates are:

- short and direct,
- easy to understand,
- aligned with your audience language,
- clear about what action is needed.

## Languages and Variants

Akeed supports Arabic, English, Urdu, Spanish and French templates with multiple styles.

| Language | Available styles |
| --- | --- |
| Arabic | Modern Standard, Egyptian, Gulf, Short, No opening before delivery |
| English | Friendly, Professional, Direct, Short, No opening before delivery |
| Urdu | Standard, Short |
| Spanish | Standard, Short |
| French | Standard, Short |

### Automatic language

With **Automatic, by customer number**, the customer's phone number decides the language: Arabic for Arab countries, Urdu for Pakistan, Spanish for Spain and Spanish-speaking Latin America, French for France, and English for everyone else.

If a language shows **Not available yet** in your settings, its WhatsApp message is paused or still in review. Customers who would get it receive English until it is back.

### Language the customer shopped in

For Shopify stores. With **By the language the customer shopped in**, each customer gets the message in the language they used on your store. A language Akeed does not send in gets English. If the order has no language, the customer number decides, as in Automatic.

## How To Choose the Right Style

### Arabic stores (general)

Start with **Modern Standard**.

### Egyptian-heavy customer base

Try **Egyptian** for more natural tone.

### Gulf-heavy customer base

Try **Gulf**.

### High-volume, fast ops

Try **Short** for quicker scanning and faster replies.

### Arabic customers from several countries

If your settings offer **Automatic by country**, choose it to let the customer's phone number decide: Egyptian for numbers starting +20, Gulf for Saudi Arabia, the UAE, Bahrain, Qatar, Kuwait and Oman, and Modern Standard for other Arabic numbers.

### English audiences

- **Friendly**: conversational tone.
- **Professional**: formal business tone.
- **Direct**: concise and action-first.

### Stores that don't allow opening the shipment

Choose **No opening before delivery** if customers can't open the shipment before accepting delivery. The message tells them so before they confirm, and that they can exchange or return the order if needed, so pick it only if your store offers that. It is available in Arabic and English; choose it for each language. To repeat the notice in the reminder, leave the reminder on **Same as the first message**.

> [!INFO]
> If you are unsure, start with Modern Standard (Arabic) and Friendly (English), then optimize based on response metrics.

## Reminder Message

Customers who have not replied get a reminder. Where your settings show a **Reminder message** section, you can pick a separate reminder style for each language. **Same as the first message** repeats your first message, which is also what happens when you choose nothing.

## Order Details in the Message

Some styles also show what the customer ordered and where it will be delivered: the items, the region and the address. Such a style is sent only when the order carries those details. When it does not, the customer gets the default style of the same language, so the message never arrives with empty lines.

## Store Logo on Your Messages

**Settings › Message** has a **Store logo** card. Upload a PNG or JPEG logo (up to 5 MB, at least 64 pixels on the shorter side). Akeed centres it on a white banner, and the banner appears at the top of your confirmation and reminder messages. The preview beside your settings shows the banner too.

The logo is included on every plan of a Shopify store and on every Akeed account outside Shopify.

Use **Replace logo** to change it; the new banner is used for the next messages. **Remove** takes the logo off, and your messages go back to text only. The wording and the buttons do not change, and if WhatsApp cannot show the image, the message is sent as text.

## Best Practices for Better Replies

1. Keep the message focused on one decision: confirm or cancel.
2. Avoid extra promotional text inside confirmation templates.
3. Make sure order number and total are easy to scan.
4. Use language your customer actually speaks day-to-day.
5. Re-check template after changing audience targeting or market.

## A/B Testing Approach (Simple)

Use a weekly testing rhythm:

1. Pick one template change only.
2. Run it for 5–7 days.
3. Compare:
   - reply rate,
   - confirmation rate,
   - no-reply volume.
4. Keep winner, then test next change.

Do not change multiple settings at once, or you will not know what improved performance.

## Common Mistakes

| Mistake | Better Approach |
| --- | --- |
| Picking a style based on preference only | Pick based on customer response data. |
| Using long wording for all stores | Use short variants when speed and clarity are more important. |
| Ignoring language-market fit | Match message language and tone to your main customer segment. |
| Changing template + timing + follow-up together | Test template changes separately. |

## Troubleshooting

### Customers read but do not click confirm/cancel

- Try a clearer and shorter variant.
- Re-check whether the action request is explicit.
- Use a style closer to customer dialect.

### Confirmation rate dropped after template change

- Roll back to last stable variant.
- Test one new variant for a full week.

### Too many no-reply cases after template update

- Pair template optimization with follow-up enabled.
- Re-check send timing and quiet hours.

## FAQ

### Should I use the same template for all customers?

Not always. If your audience segments differ by region/language, use the best-fitting variant.

### Is shorter always better?

Not always. Short is great for speed, but clarity is the top priority.

### How often should I change templates?

Only when data suggests improvement potential. Frequent random changes make performance hard to read.

### Where can I preview template output?

In Settings, on the message tab. The preview shows the approved WhatsApp text for the style you choose, filled with sample values. With **Automatic by country**, it shows your saved style; each customer gets the style of their country. If a style has no text to show yet, the preview says so.

See also: [Automation Rules](/docs/automation-rules)

## Thank-you messages

In **Settings › Message**, turn on **Send a thank-you after confirmation or cancellation**, then save. One switch covers both outcomes. It starts off for every store. Read the two examples before enabling it; Akeed manages the wording, which follows the language and style of the latest message sent to the customer.

Each thank-you uses the normal message price: **EGP 1** from Akeed's number (EGP 0.5 from your own number) outside Shopify, or **1 message from your plan** in Shopify. The charge appears beside the switch. If there is no balance or plan allowance left, Akeed skips the thank-you and keeps the customer’s confirmation or cancellation. Failed delivery restores the message charge.

Turning it off stops thank-you messages that have not started sending. It does not send messages for past replies when you turn it back on. Thank-you messages are sent only for customer replies, never for test orders, staff cancellations or automatic cancellations.

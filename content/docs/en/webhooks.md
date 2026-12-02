---
title: Webhooks
description: Get the customer's answer on your own server the moment they confirm or cancel an order on WhatsApp.
order: 6
slug: webhooks
---

## Overview

A webhook tells your server when a customer answers Akeed's WhatsApp confirmation. When the customer confirms or cancels, Akeed sends one signed HTTPS request to the address you choose. Your system can then ship the order, stop it or update its own records without checking the dashboard.

**Customer answers on WhatsApp → Akeed saves the answer → signed `POST` to your server → your system updates the order**

> [!INFO]
> Webhooks are available on standalone accounts. They cover every order the account confirms, whether it came from the [Server API](/docs/server-api), an import, a connected store or the dashboard.

## Before You Start

| You need | Details |
| --- | --- |
| A standalone account | Owners and admins can change the webhook. Viewers can see it. |
| A public HTTPS address | Port 443, a valid certificate and a public host name. Private, local and internal addresses are refused. |
| A server that keeps the raw body | The signature is computed over the exact bytes Akeed sends, before JSON parsing. |

## Set Up the Webhook

1. Open **Settings → Webhooks**.
2. Enter your endpoint URL, for example `https://example.com/akeed-webhook`.
3. Choose the events: **Order confirmed**, **Order canceled** or both.
4. Select **Save**. Akeed shows the signing secret once. Copy it and store it on your server, for example in an environment variable.
5. Select **Send test**. Akeed sends a `webhook.test` event right away and shows the status code your server returned.

**Recent deliveries** in the same tab lists the last events, their order reference, the last HTTP status and whether they were delivered, are being retried or failed.

> [!WARNING]
> The signing secret proves that a request comes from Akeed. Keep it on your server only. If it leaks, rotate it.

## Events

| Event | Sent when |
| --- | --- |
| `order.confirmed` | The customer confirms the order on WhatsApp. |
| `order.canceled` | The customer cancels the order on WhatsApp. |
| `webhook.test` | You select **Send test**. It is never sent for a real order. |

Events are sent only for answers the customer gives on WhatsApp. A status you change yourself in the dashboard, an automatic no-reply cancellation and test orders do not send an event.

If an order is confirmed again later, for example after a change to the order, the new answer is a new event with a new `id`.

## Payload

Every request is a JSON object with the same envelope.

```json
{
  "id": "evt_6f1c0a7d2b9e4f3a8c5d1e2f3a4b5c6d",
  "type": "order.confirmed",
  "apiVersion": "1",
  "createdAt": "2026-12-02T15:00:04.120Z",
  "data": {
    "orderId": "3f2b8c1e-5a7d-4e9f-b6c2-1d8e7f6a5b4c",
    "verificationId": "8a7b6c5d-4e3f-4a1b-9c8d-7e6f5a4b3c2d",
    "externalOrderId": "WEB-10045",
    "orderNumber": "10045",
    "status": "confirmed",
    "source": "customer",
    "respondedAt": "2026-12-02T15:00:03.000Z"
  }
}
```

| Field | Meaning |
| --- | --- |
| `id` | The event id. It is the same on every retry of this event. Use it to ignore duplicates. |
| `type` | `order.confirmed`, `order.canceled` or `webhook.test`. |
| `apiVersion` | The payload version, currently `"1"`. New optional fields can appear without a new version. Breaking changes get a new version. |
| `createdAt` | When Akeed recorded the event, in UTC. |
| `data.orderId` | Akeed's order id, the same `orderId` the Server API returned. |
| `data.verificationId` | Akeed's id for the WhatsApp confirmation. |
| `data.externalOrderId` | Your own order id: the `externalOrderId` you sent to the Server API, the reference from your import, or the store platform's order id. |
| `data.orderNumber` | The order number shown to the customer, or `null`. |
| `data.status` | `confirmed` or `canceled`. |
| `data.source` | Who answered. Always `customer` today. |
| `data.respondedAt` | When the customer answered, in UTC. |

The payload has no customer name, phone number, address or amount. Look those up in your own system with `externalOrderId`.

A `webhook.test` event has `"data": { "test": true }`.

## Headers

| Header | Value |
| --- | --- |
| `Content-Type` | `application/json` |
| `User-Agent` | `Akeed` |
| `X-Akeed-Event-Id` | The event id, the same as `id` in the body. |
| `X-Akeed-Event-Type` | The event type, the same as `type` in the body. |
| `X-Akeed-Timestamp` | When this attempt was signed, in Unix seconds. |
| `X-Akeed-Signature` | `v1=` followed by the signature in lowercase hex. |

## Verify the Signature

Akeed signs every attempt with HMAC-SHA256:

1. Take the `X-Akeed-Timestamp` value, a dot, and the raw request body: `<timestamp>.<body>`.
2. Compute HMAC-SHA256 of that text with your signing secret as the key.
3. Compare the lowercase hex result with each `v1=` value in `X-Akeed-Signature`, in constant time.
4. Refuse the request if the timestamp is more than 5 minutes from your clock.

After you rotate the secret, the header carries two signatures for 24 hours, the new one first: `v1=<new>,v1=<old>`. Accept the request if any of them matches.

This Node.js function is the one Akeed's own tests run against real deliveries:

```ts
import { createHmac, timingSafeEqual } from 'node:crypto';

export type VerifyResult =
  | { ok: true }
  | {
      ok: false;
      reason: 'missing_header' | 'stale_timestamp' | 'bad_signature';
    };

/**
 * Checks an Akeed webhook. `rawBody` must be the exact bytes received,
 * before any JSON parsing.
 */
export function verifyAkeedWebhook(input: {
  rawBody: string | Buffer;
  timestampHeader: string | undefined;
  signatureHeader: string | undefined;
  secret: string;
  toleranceSeconds?: number;
  nowSeconds?: number;
}): VerifyResult {
  const { timestampHeader, signatureHeader } = input;
  if (!timestampHeader || !signatureHeader)
    return { ok: false, reason: 'missing_header' };

  const timestamp = Number(timestampHeader);
  const now = input.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (
    !Number.isInteger(timestamp) ||
    Math.abs(now - timestamp) > (input.toleranceSeconds ?? 300)
  )
    return { ok: false, reason: 'stale_timestamp' };

  const expected = createHmac('sha256', input.secret)
    .update(`${timestampHeader}.`)
    .update(input.rawBody)
    .digest();

  // During a secret rotation the header carries two signatures.
  const matches = signatureHeader.split(',').some((part) => {
    const [scheme, hex] = part.trim().split('=');
    if (scheme !== 'v1' || !/^[0-9a-f]{64}$/.test(hex ?? '')) return false;
    return timingSafeEqual(Buffer.from(hex, 'hex'), expected);
  });
  return matches ? { ok: true } : { ok: false, reason: 'bad_signature' };
}
```

Use it with the raw body. In Express:

```ts
import express from 'express'
import { verifyAkeedWebhook } from './verify-akeed-webhook'

const app = express()

app.post(
  '/akeed-webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const check = verifyAkeedWebhook({
      rawBody: req.body,
      timestampHeader: req.get('X-Akeed-Timestamp'),
      signatureHeader: req.get('X-Akeed-Signature'),
      secret: process.env.AKEED_WEBHOOK_SECRET!,
    })
    if (!check.ok) return res.status(401).end()

    const event = JSON.parse(req.body.toString('utf8'))
    if (await alreadyProcessed(event.id)) return res.status(200).end()

    await saveForProcessing(event)
    res.status(200).end()
  }
)
```

`alreadyProcessed` and `saveForProcessing` stand for your own storage, for example a table with a unique `event_id` column.

## Respond Quickly

Answer with any `2xx` status within 10 seconds. Save the event first and do slow work, such as calling a shipping company, afterwards. Akeed ignores the response body.

| Your answer | What Akeed does |
| --- | --- |
| `2xx` | Delivered. No more attempts. |
| `408`, `429` or `5xx` | Tries again later. |
| No answer within 10 seconds, connection or TLS failure | Tries again later. |
| A redirect (`3xx`) | Failed. Akeed does not follow redirects, so use the final address. |
| Any other `4xx` | Failed. No more attempts. |

## Retries

Akeed delivers each event **at least once**. A failed attempt is retried with growing, randomized waits: up to 30 seconds after the first failure, then up to 1, 2 and 4 minutes, and so on, never more than 1 hour. A `Retry-After` header on a `429` or `503` is respected, up to 1 hour.

An event is attempted at most 8 times within 24 hours of the customer's answer. After that it shows as **Failed** in **Recent deliveries** and is not sent again. The answer is always in **Confirmations** in your dashboard.

Delivery usually starts within seconds and always within about 30 seconds.

What this means for your server:

- **Expect duplicates.** A retry can arrive after your server already processed the event, for example when your `200` was lost. Ignore an `id` you have already seen.
- **Do not rely on order.** Events for different orders can arrive in any order. Use `respondedAt` if you need to compare two answers.
- **Turning the webhook off** stops new events and skips events that were still waiting.

## Rotate the Secret

Select **Rotate secret** in **Settings → Webhooks**. Akeed shows the new secret once and starts signing with it immediately. The old secret keeps working for 24 hours, so you can update your server without missing an event.

## Security Checklist

- Verify the signature on every request and refuse stale timestamps.
- Keep the secret in server configuration, never in front-end code or a repository.
- Use the raw body for the signature. Parsing and re-serializing the JSON changes the bytes.
- Ignore events whose `id` you have already processed.
- Akeed only sends to public HTTPS addresses on port 443 and checks the address again on every attempt.

## Troubleshooting

| What you see | What to check |
| --- | --- |
| "This address is not reachable from the internet" when saving | The host name resolves to a private or local address. Use a public HTTPS address. |
| Test shows "Akeed could not reach your server" | DNS, the firewall, port 443 and the TLS certificate, including the full chain. |
| Test shows HTTP `401` | Your signature check failed. Check that you use the raw body and the current secret. |
| Test shows HTTP `404` or `405` | The path is wrong or the route does not accept `POST`. |
| Deliveries show **Retrying** | Your server answered `5xx`, `429` or did not answer within 10 seconds. Akeed keeps trying for 24 hours. |
| No event for an order | The answer did not come from the customer on WhatsApp, the event type is not selected, or the webhook was off at the time. |

For help, contact [support](/support) with the event id from **Recent deliveries**. Never send your signing secret.

## Related Guides

- [Server API](/docs/server-api)
- [Order Confirmation](/docs/order-confirmation)
- [Using Akeed Without Shopify](/docs/standalone-platform)

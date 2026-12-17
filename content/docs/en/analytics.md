---
title: Analytics
description: Understand your key COD confirmation metrics and use them to improve shipping quality and reduce losses.
order: 10
slug: analytics
---

## Overview

Analytics in Akeed help you answer one practical question:

**Are we shipping the right COD orders at the right time?**

Use your dashboard metrics to track confirmation quality, identify bottlenecks, and improve operational decisions week by week.

## The Metrics That Matter Most

Not every number has the same operational value. Focus on these first:

| Metric | Why it matters |
| --- | --- |
| Confirmation rate | Shows how many sent confirmations convert into real, ship-ready orders. |
| Reply rate | Shows whether customers are engaging with your messages. |
| No-reply volume | Shows possible timing/message fit issues. |
| Failed sends | Highlights delivery or configuration issues. |
| Usage progress | Protects you from unexpectedly hitting your plan limit or running out of balance. |

## Metric Definitions (Merchant View)

### Confirmation Rate

The share of messaged orders confirmed. Orders marked WhatsApp undeliverable are excluded unless there is delivery or read evidence.

High confirmation rate usually means:

- good customer intent,
- clear template wording,
- healthy timing setup.

### Reply Rate

How many customers responded (confirm or cancel) after send.

If reply rate is low, review template clarity and message timing before making big policy changes.

### Awaiting Response

Orders that were sent but still have no final customer response yet.

A temporary increase is normal during traffic peaks, but sustained growth means your follow-up/timing strategy likely needs adjustment.

### Failed Sends

Messages that could not be sent.

Track this daily. Even a small failure spike can quietly reduce your effective confirmation volume.

### Usage (Used / Limit)

On Shopify, this shows progress against your plan’s included confirmations. On a standalone account, watch your balance instead.

Use this as an operations signal, not only billing info.

> [!WARNING]
> If usage reaches your limit or your balance runs out, new confirmations may stop until renewal, upgrade or a top-up.

### Money Saved

The orders canceled through Akeed in the period, multiplied by what one refused cash-on-delivery order costs you (shipping out and back). It counts every cancellation Akeed handled: by the customer, after no reply, a number not on WhatsApp, an unpaid deposit, or a duplicate you canceled. Orders you canceled in your store yourself are not counted.

Until you set your own cost, Akeed uses a typical cost for your currency and marks the figure **Estimate**. Owners and admins can select **Change** on the card to enter their real cost.

## How To Read Trends (Weekly)

Use a simple weekly review:

1. Compare this week vs last week for confirmation rate and reply rate.
2. Check if no-reply volume moved in the opposite direction.
3. Check failed sends and usage pressure.
4. Make one controlled change (template, timing, or follow-up).
5. Review impact next week.

Do not optimize based on one day only.

## Suggested Alert Thresholds

| Signal | Suggested threshold | Action |
| --- | --- | --- |
| Reply rate drop | Down >10% vs prior period | Review template tone and send timing. |
| No-reply increase | Up >15% week-over-week | Enable/retune follow-up and escalation windows. |
| Failed sends | Sudden spike | Verify phone quality and settings. |
| Usage pressure | 80% and 95% of your plan, or a low balance | Upgrade your plan or top up before the limit hits. |

## Common Mistakes

| Mistake | Better approach |
| --- | --- |
| Looking only at total confirmed count | Track rates, not only raw volume. |
| Changing many settings at once | Change one variable per review cycle. |
| Ignoring failed sends because volume is small | Treat failures as early warning signals. |
| Reviewing data without date-range consistency | Compare equal periods (e.g., last 7 days vs previous 7 days). |

## Troubleshooting by Metric Pattern

### Reply rate down, failed sends stable

- Likely content/timing issue.
- Test a different template variant.
- Re-check quiet hours and first-send delay.

### Reply rate stable, confirmation rate down

- Customers are replying but canceling more.
- Review offer/expectation alignment and order quality upstream.

### No-reply up, usage normal

- Follow-up timing may be too late.
- First send may be missing customer active windows.

### Usage near limit with strong performance

- Good problem: demand is healthy.
- Upgrade your plan or top up before sends stop.

## FAQ

### What should I optimize first?

Start with reply rate and confirmation rate. They are your strongest quality signals.

### How often should I review analytics?

Daily quick check, weekly decision review.

### Is high volume always good?

Only if quality holds. High volume with weak rates can hide expensive operational waste.

### Where do I improve outcomes after reviewing analytics?

Adjust automation timing and template style first.

See also: [Automation Rules](/docs/automation-rules)

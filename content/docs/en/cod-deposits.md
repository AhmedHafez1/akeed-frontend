---
title: COD Deposits
description: Ask confirmed cash-on-delivery orders for a deposit, review the receipt, and ship with the right amount to collect.
order: 13
slug: cod-deposits
---

## Overview

After a customer confirms a COD order, Akeed can ask them on WhatsApp to pay a deposit by InstaPay or wallet transfer and send the receipt. The order waits until you review the receipt, so you only ship orders with money behind them.

Akeed does not collect or check money. Always check that the deposit reached your own account before you accept it. Shopify stores on Basic, Pro and Scale can use COD deposits. Starter stores that already had deposits enabled keep them while they stay on Starter.

## Switch It On

1. Open **Settings › Deposit**.
2. Tick **Ask for a deposit after the customer confirms**.
3. Choose **Fixed amount** or **Percentage of order total**, and enter the amount. Add a **Minimum order total** if small orders should skip the deposit.
4. Enter the **Account holder name** and an **InstaPay link**, a wallet number or both.
5. Choose how long customers have to pay under **Mark as not paid after**.
6. Check the **Message preview**: it is the exact message the customer gets.
7. Click **Save**.

Under **Ask for a deposit from**, choose **All orders** or **Risky customers only**. With **Risky customers only**, customers with the Trusted badge or no badge confirm without a deposit. You can still ask for a deposit on any order that has not been sent yet, from its **⋯** menu.

## Review a Receipt

When the customer sends a receipt, the order shows **Receipt to review** under **Needs your action**. Click **Receipts to review** to see only these orders, then click **Review** on an order.

- **Deposit received**: the money reached your account. Akeed confirms the order and works out the COD amount.
- **Ask for a new receipt**: the receipt is wrong or unreadable. Akeed asks the customer on WhatsApp for a new one.
- **Skip deposit**: confirm the order without a deposit. The customer pays the full total on delivery.

The order details show the order total, the deposit and the COD amount to collect, side by side with the receipt. Click the receipt to see it at full size. Receipts are deleted after 30 days.

## Shopify Tags and a Saved View

Akeed keeps one deposit tag on the Shopify order, so your team can see where it stands without opening Akeed:

- `Akeed: Waiting for deposit`: the customer confirmed and has not sent a receipt yet.
- `Akeed: Receipt to review`: a receipt is waiting for you.
- `Akeed: Deposit Not Paid`: the deadline passed without a receipt.
- `Akeed: Deposit Received`: you accepted the deposit.

`Akeed: Verified` is added only after the deposit is settled and the COD amount is ready. Keep shipping on `Akeed: Verified`, not on the order being created.

To list orders waiting for a deposit in Shopify:

1. Open **Orders** in Shopify admin.
2. Filter by **Tagged with** `Akeed: Receipt to review` (or another deposit tag).
3. Click **Save as** and name the view, such as **Deposits to review**.

## Check the Amount Before You Ship

### When Akeed Updates the Order

With **Discount the Shopify order by the deposit** ticked, Akeed edits the Shopify order after you accept the deposit, so the amount still to pay drops by the deposit. Check the order's outstanding amount in Shopify before you ship: it is the amount the courier collects. If the edit fails, the order shows **Shopify update failed**; click **Try again**.

### When You Use Your Own Shipping Workflow

With the discount option off, Akeed does not edit the order. Akeed shows **Confirm COD amount** instead:

1. Open the order in Akeed and click **Copy** next to **COD to collect**.
2. Enter that amount where your courier or shipping app reads the COD amount.
3. Back in Akeed, tick the check box and click **Confirm COD amount**.

Akeed also writes the order total, the deposit and the COD amount to the Shopify order field `akeed.cod_deposit`, for shipping apps that read it.

## Unpaid Orders

When the deadline passes without a receipt, the order shows **Deposit not paid** under **Needs your action**.

- By default, you decide: open the order and click **Cancel order**, or wait for the receipt.
- With **Cancel unpaid orders automatically** ticked, Akeed cancels the order in Shopify when the deadline passes.

## Messages and Billing

The deposit request replaces the thank-you message and uses 1 message. Each deposit reply, such as **Receipt received** or **Deposit confirmed**, also uses 1 message. Asking for a new receipt uses 1 message.

---
title: Using Akeed Without Shopify
description: Confirm cash-on-delivery orders on WhatsApp from any store. Connect WooCommerce or EasyOrders, add orders manually or import a file, and pay per message from a prepaid balance.
order: 2
slug: standalone-platform
---

## Overview

**Akeed — COD confirmation infrastructure for merchants.**

Akeed is not only for Shopify. If you sell on social media, through a marketplace, on another platform, or from a spreadsheet, you can use Akeed on its own. You add your cash-on-delivery (COD) orders to Akeed, Akeed confirms each one with the customer on WhatsApp, and you see the result in your dashboard.

This is called the **standalone** way of using Akeed. The confirmation flow is the same as on Shopify. Only the way orders arrive and the way you pay are different.

> [!INFO]
> Akeed is for COD order confirmation. It does not send confirmation messages for orders that are already paid online.

## Who It Is For

- Merchants who sell on Instagram, Facebook, WhatsApp or through a call center.
- Merchants who get orders from a marketplace, a website or a platform Akeed does not connect to yet.
- Teams that keep their COD orders in Excel or Google Sheets.

## Two Ways to Add Orders

| Way | Best for | Where |
| --- | --- | --- |
| Verify one order | A single order, or a quick test. | **Verify order** on the dashboard. |
| Import from a file | Many orders at once from a CSV or Excel file. | **Import from file** in the top bar. See [Bulk Order Import](/docs/bulk-order-import). |

Both ways send the same WhatsApp confirmation and use the same follow-up and no-reply rules. Imported orders appear in your **Confirmations** list together with every other order.

If you have your own website or order system, it can also send orders to Akeed automatically. See [Server API](/docs/server-api).

## Connect a Store Instead

If your store runs on WooCommerce or EasyOrders, you do not add orders yourself. Choose the platform when you sign up, approve the connection once, and every new COD order reaches Akeed by itself. Akeed also records the customer's answer on the order in your store. See [Connect WooCommerce](/docs/woocommerce) and [Connect EasyOrders](/docs/easyorders).

An account takes its orders from one source. An account connected to a store does not use **Verify order**, file import or the Server API.

> [!INFO]
> Only owners and admins can add or import orders. Viewers can see orders and results but cannot change anything.

## Set Up in Three Steps

1. **Create your account.** Sign up and confirm your email address.
2. **Set up your store.** Enter your store name and your own WhatsApp number. Akeed sends messages to customers from its official WhatsApp number, so you do not need to connect a number.
3. **Try the message.** Akeed sends a free test confirmation to your own number so you can see what customers see. You can skip this step.

After that you are live. Add your first order or import a file.

New standalone accounts start with these defaults: the first message is sent right away, one follow-up goes out after 2 hours, and an order with no reply is marked **No reply** 12 hours after that follow-up. Quiet hours are off, so messages go out at any hour. Turn them on to hold messages from 22:00 to 09:00. You can change them in Settings. See [Automation Rules](/docs/automation-rules).

## How Your Balance Works

Standalone accounts do not use a monthly plan. You top up a **balance** in Egyptian pounds and pay per message sent.

| Rule | Details |
| --- | --- |
| One message | Each WhatsApp message sent to a customer from Akeed's number costs **EGP 1**. From your own WhatsApp Business number it costs **EGP 0.5**. |
| Follow-ups | A reminder to a customer who has not replied is another message, at the same price. |
| Failed sends | If WhatsApp does not accept a message, its cost returns to your balance automatically. |
| Free messages | New accounts receive **40 free messages** once, with no credit card. Your balance is shown in the app. |
| Price | A message and its follow-up cost EGP 2 together from Akeed's number, at the time of writing. |
| No subscription | You pay only when you top up. There is no monthly charge. |

### Topping up

Open **Billing & balance**, choose an amount, and continue to checkout. You can top up from EGP 100 to EGP 5,000 at a time, in steps of EGP 50. For example, EGP 500 pays for 500 messages from Akeed's number. Payment is handled by **Paymob**, the Egyptian payment provider, and you can pay by card or with Vodafone Cash. Prices are in Egyptian pounds and may change, so the price shown on the billing page is always the one that applies.

Larger top-ups add bonus messages: 4% from EGP 500, 8% from EGP 1,000, 10% from EGP 2,000 and 12% at EGP 5,000. For example, EGP 1,000 adds 80 bonus messages. The billing page shows the bonus before you pay. If a top-up is refunded, its bonus is removed too.

Akeed never asks for or stores your card or wallet details. The amount is added to your balance after Paymob confirms the payment.

> [!WARNING]
> When your balance runs out, new confirmations stop until you top up. Watch your balance, and top up before sending a large import.

## What Is Different from Shopify

| | Shopify | WooCommerce or EasyOrders | Standalone |
| --- | --- | --- | --- |
| How orders arrive | Automatically from your store. | Automatically from your store. | You add them, one by one, from a file or from your server. |
| Where results appear | Your Akeed dashboard and your Shopify order. | Your Akeed dashboard and the order in your store. | Your Akeed dashboard. |
| How you pay | A monthly plan billed by Shopify. | A prepaid balance topped up through Paymob. | A prepaid balance topped up through Paymob. |

For orders you add yourself, Akeed does not change anything in another system. Use the status in your dashboard to decide what to ship.

## Common Mistakes

| Mistake | Better Approach |
| --- | --- |
| Starting a large import with a low balance | Check your balance first. Akeed will not start unless your balance covers every order in the import. |
| Shipping before the customer confirms | Ship **Confirmed** orders first. |
| Forgetting that follow-ups cost a message | Plan for up to EGP 2 per order from Akeed's number. |
| Expecting online-paid orders to be confirmed | Only COD orders are confirmed. |

## FAQ

### Do I need a Shopify store?

No. Standalone accounts do not need Shopify or any other platform.

### Is Akeed different for Shopify stores?

Shopify stores install Akeed from Shopify, receive orders automatically and use a monthly plan billed by Shopify. Other merchants create an account, connect a WooCommerce or EasyOrders store or add their own orders, and pay per message from a prepaid balance.

### Do I need my own WhatsApp Business account?

No. Akeed sends confirmations from its official WhatsApp number by default. You can also connect your own WhatsApp Business number so customers get confirmations from your business number, with Akeed's number as a backup. See [Use Your Own WhatsApp Number](/docs/own-whatsapp-number).

### Can my team share one account?

Yes. Owners and admins can add and import orders. Viewers have read-only access.

## Related Guides

- [Connect WooCommerce](/docs/woocommerce)
- [Connect EasyOrders](/docs/easyorders)
- [Bulk Order Import](/docs/bulk-order-import)
- [Server API](/docs/server-api)
- [Getting Started](/docs/getting-started)
- [Order Confirmation](/docs/order-confirmation)
- [General FAQ](/docs/general-faq)

---
title: Webhook’lar
description: Müşteri WhatsApp’ta siparişi onayladığı veya iptal ettiği anda yanıtını kendi sunucunuzda alın.
order: 6
slug: webhooks
---

## Genel Bakış

Webhook, müşterinin yanıtını sunucunuza bildirir. Müşteri WhatsApp’ta onayladığında veya iptal ettiğinde Akeed seçtiğiniz adrese imzalı bir HTTPS isteği gönderir. Böylece sisteminiz paneli açmadan siparişi gönderebilir veya durdurabilir.

**Müşteri WhatsApp’ta yanıt verir → Akeed yanıtı kaydeder → sunucunuza imzalı istek → sisteminiz siparişi günceller**

[Geliştiriciler için tam kılavuzu açın (İngilizce)](/en/docs/webhooks)

> [!INFO]
> Webhook’lar bağımsız hesaplarda kullanılabilir ve her kaynaktan gelen siparişleri kapsar: [Server API](/docs/server-api), içe aktarma, bağlı mağaza veya panel.

## Kurulum

1. **Ayarlar → Webhook’lar** bölümünü açın.
2. Uç nokta URL’sini girin. `https://` ile başlamalı ve internetten erişilebilir olmalıdır.
3. Olayları seçin: **Sipariş onaylandı**, **Sipariş iptal edildi** veya ikisi, ardından **Kaydet**’i seçin.
4. **İmzalama anahtarı** yalnızca bir kez gösterilir. Kopyalayıp geliştiricinize güvenli bir şekilde iletin.
5. Sunucunuzun istekleri aldığını görmek için **Test gönder**’i seçin.

> [!WARNING]
> İmzalama anahtarı isteğin Akeed’den geldiğini kanıtlar. Yalnızca sunucuda saklayın; sızarsa **Anahtarı değiştir**’i seçin.

## Bilmeniz Gerekenler

| Soru | Yanıt |
| --- | --- |
| Olay ne zaman gönderilir? | Yalnızca müşteri WhatsApp’ta kendisi yanıt verdiğinde. Panelde yaptığınız değişiklikler olay göndermez. |
| İstekte ne var? | Sisteminizdeki sipariş kimliği, durumu ve yanıt zamanı. Müşterinin adı, telefonu, adresi veya tutar yoktur. |
| Sunucum kapalıysa ne olur? | Akeed 24 saat içinde 8 kereye kadar yeniden dener. |
| Bir olay iki kez gelebilir mi? | Evet. Her olayın sabit bir kimliği vardır; sisteminiz daha önce işlediği kimliği yok saymalıdır. |
| Gönderimleri nerede görürüm? | Aynı ekrandaki **Son gönderimler** bölümünde. |

## İlgili Kılavuzlar

- [Geliştiriciler için tam kılavuz (İngilizce)](/en/docs/webhooks)
- [Server API](/docs/server-api)
- [Sipariş Onayı](/docs/order-confirmation)

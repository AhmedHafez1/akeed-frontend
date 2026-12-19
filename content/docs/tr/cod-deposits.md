---
title: Kapıda ödeme kaporaları
description: Onaylanan kapıda ödeme siparişlerinden kapora isteyin, dekontu inceleyin ve doğru tahsilat tutarıyla gönderin.
order: 13
slug: cod-deposits
---

## Genel bakış

Müşteri kapıda ödeme siparişini onayladıktan sonra Akeed, WhatsApp’ta InstaPay veya cüzdan havalesiyle kapora ödemesini ve dekontu göndermesini isteyebilir. Sipariş, dekontu inceleyene kadar bekler; böylece yalnızca arkasında para olan siparişleri gönderirsiniz.

Akeed para tahsil etmez ve kontrol etmez. Kabul etmeden önce kaporanın kendi hesabınıza geçtiğini mutlaka kontrol edin. Shopify mağazaları Basic, Pro ve Scale planlarında kapıda ödeme kaporalarını kullanabilir. Kaporaları Starter’da daha önce etkinleştiren mağazalar, Starter’da kaldıkları sürece kullanmaya devam edebilir.

## Açın

1. **Ayarlar › Kapora** sayfasını açın.
2. **Müşteri onayladıktan sonra kapora iste** seçeneğini işaretleyin.
3. **Sabit tutar** veya **Sipariş toplamının yüzdesi** seçin ve tutarı girin. Küçük siparişler kaporasız geçsin istiyorsanız **En düşük sipariş toplamı** ekleyin.
4. **Hesap sahibinin adı** ile bir **InstaPay bağlantısı**, cüzdan numarası veya ikisini girin.
5. Müşterinin ne kadar sürede ödeyeceğini **Şu süreden sonra ödenmedi say** altında seçin.
6. **Mesaj önizlemesi** bölümüne bakın: müşterinin aldığı mesajın aynısıdır.
7. **Kaydet** düğmesine tıklayın.

**Kapora istenecekler** altında **Tüm siparişler** veya **Yalnızca riskli müşteriler** seçeneğini seçin. **Yalnızca riskli müşteriler** seçiliyken Güvenilir rozetli veya rozetsiz müşteriler kapora olmadan onaylar. Henüz gönderilmemiş herhangi bir sipariş için yine de **⋯** menüsünden kapora isteyebilirsiniz.

## Dekontu inceleyin

Müşteri dekont gönderdiğinde sipariş, **İşlem bekleyenler** altında **İncelenecek dekont** olarak görünür. Yalnızca bu siparişleri görmek için **İncelenecek dekontlar** düğmesine, ardından siparişteki **İncele** düğmesine tıklayın.

- **Kapora alındı**: para hesabınıza geçti. Akeed siparişi onaylar ve kapıda tahsilat tutarını hesaplar.
- **Yeni dekont iste**: dekont yanlış veya okunmuyor. Akeed müşteriden WhatsApp’ta yeni bir dekont ister.
- **Kaporayı atla**: siparişi kaporasız onaylayın. Müşteri toplamın tamamını teslimatta öder.

Sipariş ayrıntıları; sipariş toplamını, kaporayı ve kapıda tahsil edilecek tutarı dekontun yanında gösterir. Dekontu tam boyutta görmek için üzerine tıklayın. Dekontlar 30 gün sonra silinir.

## Shopify etiketleri ve kayıtlı görünüm

Akeed, Shopify siparişinde tek bir kapora etiketi tutar; ekibiniz Akeed’i açmadan siparişin durumunu görür:

- `Akeed: Waiting for deposit`: müşteri onayladı, henüz dekont göndermedi.
- `Akeed: Receipt to review`: bir dekont sizi bekliyor.
- `Akeed: Deposit Not Paid`: süre dekontsuz doldu.
- `Akeed: Deposit Received`: kaporayı kabul ettiniz.

`Akeed: Verified` yalnızca kapora sonuçlandığında ve kapıda tahsilat tutarı hazır olduğunda eklenir. Gönderimi siparişin oluşmasına değil, `Akeed: Verified` etiketine bağlayın.

Shopify’da kapora bekleyen siparişleri listelemek için:

1. Shopify yöneticisinde **Orders** sayfasını açın.
2. **Tagged with** `Akeed: Receipt to review` (veya başka bir kapora etiketi) ile filtreleyin.
3. **Save as** düğmesine tıklayın ve görünüme ad verin, örneğin **İncelenecek kaporalar**.

## Göndermeden önce tutarı kontrol edin

### Akeed siparişi güncellediğinde

**Kaporayı Shopify siparişinden düş** işaretliyse Akeed, kaporayı kabul etmenizden sonra Shopify siparişini düzenler ve kalan tutar kapora kadar düşer. Göndermeden önce Shopify’da siparişin kalan tutarını kontrol edin: kuryenin tahsil edeceği tutar budur. Düzenleme başarısız olursa sipariş **Shopify güncellenemedi** gösterir; **Tekrar dene** düğmesine tıklayın.

### Kendi gönderim akışınızı kullandığınızda

Düşme seçeneği kapalıysa Akeed siparişi düzenlemez. Bunun yerine Akeed **Kapıda tahsilat tutarını onaylayın** gösterir:

1. Siparişi Akeed’de açın ve **Kapıda tahsil edilecek tutar** yanındaki **Kopyala** düğmesine tıklayın.
2. Bu tutarı kuryenizin veya gönderim uygulamanızın kapıda tahsilat tutarını okuduğu yere girin.
3. Akeed’e dönün, onay kutusunu işaretleyin ve **Kapıda tahsilat tutarını onayla** düğmesine tıklayın.

Akeed ayrıca sipariş toplamını, kaporayı ve kapıda tahsilat tutarını, okuyan gönderim uygulamaları için Shopify sipariş alanı `akeed.cod_deposit` içine yazar.

## Ödenmeyen siparişler

Süre dekontsuz dolduğunda sipariş, **İşlem bekleyenler** altında **Kapora ödenmedi** olarak görünür.

- Varsayılan olarak karar sizindir: siparişi açıp **Siparişi iptal et** düğmesine tıklayın veya dekontu bekleyin.
- **Ödenmeyen siparişleri otomatik iptal et** işaretliyse Akeed, süre dolduğunda siparişi Shopify’da iptal eder.

## Mesajlar ve faturalandırma

Kapora talebi teşekkür mesajının yerini alır ve 1 mesaj kullanır. **Dekont alındı** veya **Kapora onaylandı** gibi her kapora yanıtı da 1 mesaj kullanır. Yeni dekont istemek 1 mesaj kullanır.

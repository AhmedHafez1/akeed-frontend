---
title: Sipariş Onayı
description: Akeed’in kapıda ödeme siparişlerini WhatsApp üzerinden nasıl onayladığını ve günlük sevkiyat akışınızda her duruma göre nasıl hareket edeceğinizi öğrenin.
order: 7
slug: order-confirmation
---

## Genel Bakış

Akeed, kapıda ödemeli siparişleri kargoya vermeden önce onaylamanıza yardımcı olur.

Yeni ve uygun bir kapıda ödeme siparişi oluşturulduğunda Akeed müşteriye bir WhatsApp onay mesajı gönderir, yanıtı bekler ve ardından panelinizdeki sipariş durumunu günceller.

Böylece ekibiniz net bir “gönder” ya da “beklet” sinyali alır.

Siparişler Shopify’dan, elle eklediğiniz bir siparişten ya da içe aktardığınız bir dosyadan gelebilir. İlk mesajdan sonra hepsi aynı akışı izler. [Akeed’i Shopify Olmadan Kullanma](/docs/standalone-platform) ve [Toplu Sipariş İçe Aktarma](/docs/bulk-order-import) kılavuzlarına bakın.

## Neden Önemli

Kapıda ödeme operasyonları genellikle iki noktada para kaybeder:

- Müşterinin niyeti doğrulanmadan kargoya verilen siparişler.
- Müşteri yanıt vermediği için teslim edilemeyen siparişler.

Sipariş onayı her ikisini de azaltmaya yardımcı olur.

## Akış Nasıl İşler

1. Akeed siparişin kapıda ödeme onayına uygun olup olmadığını kontrol eder.
2. Akeed bir WhatsApp onay mesajı gönderir.
3. Müşteri onaylar, iptal eder ya da yanıt vermez.
4. Akeed durumu günceller ve panel görünümlerine yansıtır.
5. Hatırlatma ve yanıt yok işaretleme kuralları ayarlarınıza göre uygulanır.
6. Bağlı bir mağazada Akeed yanıtı siparişe kaydeder: Shopify’da bir etiket, EasyOrders’da bir durum, WooCommerce’de bir not ya da iptal edildi durumu.

> [!INFO]
> Akeed’in ana onay akışı kapıda ödeme siparişleri içindir.

## Durumlar ve Yapmanız Gerekenler

| Durum | Anlamı | Önerilen İşlem |
| --- | --- | --- |
| Başlatılmayı bekliyor | Bir dosyadan içe aktarıldı ve bekletiliyor. Henüz mesaj gönderilmedi. | Onayı içe aktarma ekranından başlatın ya da 24 saatlik süre geçtiyse dosyayı yeniden yükleyin. |
| Beklemede | Doğrulama oluşturuldu ancak ilk mesaj henüz gönderilmedi. | Kısa bir süre bekleyin; çok uzun süre beklemede kalırsa gecikme ayarlarını gözden geçirin. |
| Gönderildi | Mesaj başarıyla gönderildi. | Müşterinin yanıtını bekleyin. |
| Teslim edildi | WhatsApp mesajın teslim edildiğini bildiriyor. | Yanıtı izlemeye devam edin. |
| Okundu | Müşteri mesajı açtı. | İzlemeye devam edin ya da hatırlatma otomasyonuna güvenin. |
| Onaylandı | Müşteri siparişi onayladı. | Sevkiyatta öncelik verin. |
| İptal edildi | Müşteri iptal etti (ya da yanıt gelmediği için satıcı iptal etti). | Kargoya vermeyin. |
| Yanıt yok | Ayarladığınız yanıt yok işaretleme süresi içinde yanıt gelmedi. | Hızla gözden geçirin ve iptal politikanızı uygulayın. |
| WhatsApp iletilemedi | WhatsApp mesajı müşterinin numarasına iletemedi. Akeed hatırlatma göndermez ve bu mesajı kullanımınıza saymaz. | Müşteriyi arayın, ardından siparişi elle onaylayın ya da iptal edin. |
| Gönderim bekliyor | Planınızın onayları veya bakiyeniz bittiği için mesaj gönderilmedi. Ücret alınmaz. | Planınızı yükseltin ya da bakiye yükleyin. Akeed mesajı otomatik olarak gönderir. |
| Başarısız | Gönderim başarısız oldu ya da engellendi. | Telefon numarasının doğruluğunu, plan kullanımını veya bakiyeni ve ayarları kontrol edin. |
| Olası kopya | Müşteri son 24 saatte aynı telefon ve tutarla başka bir sipariş verdi. Akeed bu siparişi bekletti: hiçbir şey gönderilmedi veya ücretlendirilmedi. | Önceki siparişle karşılaştırın, ardından onayı gönderin veya siparişi iptal edin. |
| Riskli müşteri | Müşteride Riskli rozeti var ve mağazanız siparişlerini bekletiyor. Akeed bu siparişi bekletti: hiçbir şey gönderilmedi ve ücretlendirilmedi. | Onayı gönderin, kapora isteyin (Shopify) veya siparişi iptal edin. |

## Satıcılar İçin Pratik Akış

### 1) Önce onaylanan siparişleri gönderin

Onaylandı durumunu en güvenli sevkiyat kuyruğunuz olarak kullanın.

### 2) Yanıt yok siparişlerini her gün gözden geçirin

Yanıt yok siparişlerinin birikmesine izin vermeyin. Standart işleyişinize göre yeniden denemeye ya da iptal etmeye karar verin.

### 3) Başarısız gönderimleri takip edin

Başarısız bir gönderim yalnızca paneldeki bir sayı değil, operasyonel bir sinyaldir.

## Sık Yapılan Hatalar

| Hata | Daha İyi Yaklaşım |
| --- | --- |
| Tüm kapıda ödeme siparişlerini durumu beklemeden kargoya vermek | “Önce onaylananlar” kuralını varsayılan yapın. |
| Yanıt yok siparişlerini günlerce görmezden gelmek | Her gün yanıt yok siparişlerini gözden geçirmeyi rutin hale getirin. |
| Yedek bir süreç olmadan otomasyonu kapatmak | Otomasyonu kapatmadan önce elle takibin sorumlusunu belirleyin. |
| “Teslim edildi” durumunu “onaylandı” saymak | Kargo kararlarını yalnızca “onaylandı” belirlemeli. |

## Sorun Giderme

### Çok fazla yanıt yok siparişi var

- İlk gönderim gecikmesini azaltın.
- Hatırlatmaları açın.
- Mesaj zamanlamasının müşterilerin aktif olduğu saatlere uyduğunu kontrol edin.

### Siparişler çok uzun süre beklemede kalıyor

- Gönderim gecikmesi ayarlarını gözden geçirin.
- Otomatik doğrulamanın açık olduğunu kontrol edin.
- Siparişlerin gerçekten kapıda ödeme onayına uygun olduğunu kontrol edin.

### Başarısız onaylar artıyor

- Telefon numaralarının doğruluğunu ve ülke kodu biçimini kontrol edin.
- Mevcut plan kullanımını veya bakiyeni kontrol edin.
- Geçerli olduğunu bildiğiniz bir numaraya test onayı gönderin.

## SSS

### Akeed onaylanmayan tüm siparişleri otomatik olarak iptal eder mi?

Yalnızca ayarlarda **Yanıtsız siparişleri otomatik iptal et** seçeneğini açarsanız ve yalnızca her mesaj teslim edildikten sonra yanıtsız kalan, müşterinin onaylamadığı ya da iptal etmediği siparişler için. Aksi hâlde yanıtsız siparişler sizi bekler. Bkz. [Otomasyon Kuralları](/docs/automation-rules).

### Müşteriler yanıt yok durumundan sonra da yanıt verebilir mi?

Evet, istedikleri zaman. Akeed, onay ya da iptal olarak okuyamadığı mesajları yok sayar. Akeed siparişi zaten iptal ettiyse ve müşteri sonra onaylarsa sipariş **İptalden sonra onayladı** olarak görünür ve **İşlem bekleyenler** bölümüne taşınır. Müşteriyle **WhatsApp’tan yazın** ile ya da telefonla iletişime geçin. Sipariş, siz mağazanızda değiştirene kadar iptal edilmiş olarak kalır.

### “Teslim edildi” kargoya vermek için yeterli mi?

Hayır. Teslim edildi yalnızca mesajın müşteriye ulaştığı anlamına gelir. Kargoya güvenle vermek için **Onaylandı** durumunu esas alın.

### WhatsApp müşterinin numarasına mesaj iletemezse ne olur?

WhatsApp, Akeed’e mesajın teslim edilemeyeceğini bildirir ve sipariş **WhatsApp iletilemedi** durumuna geçer. Siparişi **WhatsApp iletilemedi** sekmesinde ve **İşlem gerekiyor** bölümünde bulursunuz. Akeed hatırlatmayı iptal eder, mesajı kullanımınıza saymaz ve Shopify’da siparişe `Akeed: WhatsApp Undeliverable` etiketini ekler. Müşteriyi arayın, ardından siparişi elle onaylayın ya da iptal edin.

WhatsApp üç farklı nedende aynı yanıtı verir ve hangisi olduğunu söylemez: numara WhatsApp’ta değildir, müşteri WhatsApp’ın en son koşullarını kabul etmemiştir ya da WhatsApp uygulaması güncel değildir. Bu yüzden sizin WhatsApp’tan ulaşabildiğiniz bir müşteri de burada görünebilir. Müşteriden WhatsApp’ı güncellemesini ve koşullarını kabul etmesini isteyin (WhatsApp bunu Ayarlar, ardından Yardım bölümünde gösterir). Sonraki siparişlerinin mesajları ona ulaşabilir.

### Planımın onayları veya bakiyem bittiğinde ne olur?

Yeni siparişler yine alınır, ancak mesajları **Gönderim bekliyor** durumunda bekler ve panodaki kırmızı bir uyarı kaç siparişin beklediğini ve ne yapabileceğinizi gösterir. Bunlar için ücret alınmaz. Planınızı yükselttiğinizde, bakiye yüklediğinizde ya da plan kotanız yenilendiğinde Akeed bunları en eskisinden başlayarak, gönderim gecikmesine ve sessiz saatlere uyarak otomatik olarak gönderir. 24 saatten uzun bekleyen bir sipariş kendiliğinden gönderilmez: onaylayabileceğiniz, iptal edebileceğiniz ya da yeniden deneyebileceğiniz **İşlem bekleyen** bölümüne taşınır.

Ücretli bir Shopify planında uyarı ayrıca planınızın adını taşıyan bir yenileme düğmesi sunar, örneğin **Basic planını şimdi yenile**. Mevcut planınızı Shopify’da yeniden onaylarsınız ve tam hakla 30 günlük yeni bir dönem hemen başlar; bekleyen siparişler gönderilir. Eski dönemden kalan mesajlar devretmez. Aynı düğme **Ayarlar → Plan** bölümünde mevcut planınızda da bulunur.

### Olası kopya nedir?

Yeni bir siparişin telefon numarası ve tutarı, mağazanızdaki son 24 saatteki başka bir siparişle aynıysa Akeed müşteriye iki kez yazmak yerine onu **Olası kopya** olarak bekletir. Hiçbir şey gönderilmez veya ücretlendirilmez. Siparişi, yanında önceki siparişin numarasıyla **İşlem gerekiyor** bölümünde bulursunuz. Her zamanki gibi göndermek için **Onayı gönder**, iptal etmek için **Siparişi iptal et** seçeneğini seçin. Siz seçene kadar bekletilir. Dosya içe aktarmadan gelen siparişler bekletilmez, çünkü içe aktarma olası kopyaları göndermeden önce zaten gösterir.

### Riskli bir müşterinin siparişiyle ne yapabilirim?

Mesajı gönderilmeden önce siparişin **⋯** menüsünü açın. **Beklet**, siparişi **İşlem bekleyenler** bölümünde **Riskli müşteri** olarak tutar: siz seçene kadar hiçbir şey gönderilmez ve ücretlendirilmez. Shopify’da **Kapora iste**, müşteri onayladığında ondan kapora ister. Riskli bir müşterinin her yeni siparişini bekletmek için **Ayarlar › Zamanlama ve takip** bölümünde **Riskli müşterilerin siparişlerini beklet** seçeneğini açın. Bekletilen sipariş, siz **Onayı gönder**, **Kapora iste** veya **Siparişi iptal et** seçeneğini seçene kadar bekler. Akeed hiçbir siparişi yalnızca rozet yüzünden iptal etmez. Kendi gönderdiğiniz siparişler ve test siparişleri bekletilmez.

### Zamanlamayı ve hatırlatmaları nereden ayarlarım?

Ayarlar’daki otomasyon bölümüne gidin.

Ayrıca bakın: [Otomasyon Kuralları](/docs/automation-rules)

## Değişiklik talepleri için e-posta

Değişiklik talepleri açıkken müşteri değişiklik istediğinde, WhatsApp mesaj hakkı sıfır olsa veya bildirim başarısız olsa bile talep işlem bekleyenler listesinde kalır. Akeed mevcut bildirim adresine, bu adres kullanılamıyorsa hesap sahibine tek bir ilk e-posta planlar. E-postada mağaza, sipariş, kaynak, talep zamanı ve oturum açıldıktan sonra siparişi gösteren panel bağlantısı bulunur. WhatsApp mesaj hakkı kullanılmaz. Hatırlatma e-postası veya satıcıya WhatsApp uyarısı eklenmez.

Shopify, talep açıkken Akeed: Change Requested etiketini alır. Talep çözüldüğünde veya güncellenmiş onay başarıyla gönderildiğinde bu etiket kaldırılır; diğer etiketler korunur. Bu bir uyarıdır, gönderim engeli değildir. WooCommerce ve EasyOrders mevcut eşitleme ayarlarını ve desteklenen sonuçları kullanır. Bağımsız siparişler harici mağaza güncellemesi olmadan aynı Akeed sürecini izler. E-posta veya mağaza güncellemesi başarısız olursa uyarıyı inceleyin ve talebi Akeed üzerinden işlemeye devam edin.

## Müşteri mesajları

Sipariş onaylarında Mesajlar ile tüm tarihlerdeki okunmamış mesajları bulun. Siparişteki toplam sayı yeşilse okunmamış mesaj vardır. Müşterinin metin mesajlarını görmek için sayıyı seçin. Müşteri önceki bir siparişin mesajını yanıtlamadıkça mesaj en son siparişinde görünür. Kapatınca görüntülenen mesajlar tüm mağaza için okundu olarak işaretlenir. WhatsApp üzerinden yanıtla kendi hesabınızı açar. Göndermeden önce taslağı kontrol edin.

Sahipler ve yöneticiler, müşterinin son mesajından sonraki 24 saat içinde buradan da yanıt verebilir. Yanıt, müşterinin yazdığı numaradan gider; Akeed numarasından giden yanıt mağazanızın adıyla başlar. Her yanıt bir mesaj sayılır: bağımsız sürümde Akeed numarasından EGP 1, kendi numaranızdan EGP 0.50. WhatsApp’ın reddettiği yanıt ücretlendirilmez. Yanıt göndermek siparişin mesajlarını okundu yapar. 24 saatten sonra WhatsApp üzerinden yanıtla seçeneğini kullanın.

## Müşteri geçmişi

Sipariş onaylarında, önceki siparişleri net bir eğilim gösteren müşterinin yanında Yüksek risk veya Güvenilir rozeti görünür. Yüksek risk, müşterinin iki veya daha fazla sonuçlanmış siparişi olduğu ve bunlardan iptal edilen veya yanıtsız kalanların onayladıklarına eşit ya da onlardan fazla olduğu anlamına gelir. Güvenilir, müşterinin iki veya daha fazla siparişi onayladığı ve yüksek riskli olmadığı anlamına gelir. Yeni müşterilerde ve önceki siparişleri henüz sonuçlanmamış müşterilerde rozet görünmez.

Ayrıntıları görmek için siparişi açın: müşterinin diğer siparişlerinden kaçını onayladığı, kaçının iptal edildiği ve kaçının yanıtsız kaldığı. Müşterinin başka Akeed mağazalarında iki veya daha fazla siparişi varsa bunlar da sayılır ve ayrıntılar kaç başka mağazanın dahil olduğunu gösterir. Yalnızca bu toplamları görürsünüz; diğer mağazaların adlarını, ürünlerini veya tutarlarını asla görmezsiniz. Test siparişleri sayılmaz. Müşteriler telefon numarasıyla eşleştirilir.

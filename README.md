# Kelime Macerası (PWA)

Bilgisayar ağları ve YBS terimlerini **İngilizce → Türkçe** çalışmak için iPhone uygulaması.
İlk açılıştan sonra **tamamen internetsiz** çalışır. App Store gerekmez.

- 223 hazır terim (136 ağ, 87 YBS) + kendi eklediğin terimler
- **Kartlar:** dokun, anlamı açılsın. “Biliyorum / Tekrar et” ile işaretle, ★ ile favoriye ekle
- **Test:** 4 şıklı. Tekrar etmen gereken terimleri daha sık sorar
- **Liste:** arama ve Öğrenilecek / Bildiklerim / Favoriler filtreleri
- **Ekle:** kendi terimin, yedek alma ve yedekten geri yükleme
- Bütün ilerleme iPhone içinde (IndexedDB) saklanır; uygulama kapanıp açılınca korunur

## Dosyalar ve görevleri

| Dosya | Ne işe yarar |
|---|---|
| `index.html` | Uygulamanın tek sayfası. iPhone ayarlarını (tam ekran, durum çubuğu, ana ekran simgesi, açılış ekranları) içerir; dört sekmenin HTML'i buradadır. |
| `styles.css` | Görünüm: çizgi film teması, iPhone çentik/alt çubuk boşlukları (`safe-area`), alt sekme çubuğu. Yazı tipi iPhone'un kendi yuvarlak yazısıdır; dışarıdan font indirilmez. |
| `app.js` | Uygulama mantığı: kartlar, test, liste, terim ekleme, yedek, sekme geçişleri, çevrimdışı göstergesi ve service worker kaydı. |
| `db.js` | Veri saklama katmanı. IndexedDB'de üç depo kullanır: `progress` (biliyorum/tekrar/favori/doğru-yanlış), `custom` (eklediğin terimler), `meta` (son kart, seçili sekme, test skoru). IndexedDB açılamazsa localStorage'a geçer. iOS'tan verileri kalıcı tutmasını da ister (`navigator.storage.persist`). |
| `data/terms.js` | Hazır terim listesi: `[kategori, İngilizce, Türkçe, açıklama]`. Yeni satır ekleyerek listeyi büyütebilirsin. |
| `service-worker.js` | İnternetsiz çalışmanın kalbi. İlk açılışta bütün dosyaları iPhone'a kaydeder, sonra her isteğe önce bu kayıttan cevap verir. Sürüm değişince eski kaydı siler. |
| `manifest.json` | PWA kimliği: ad, kısa ad, simgeler, renkler, `display: standalone` (tarayıcı çubuğu olmadan açılma). |
| `icons/` | `apple-touch-icon.png` (iPhone ana ekran simgesi, 180 px), `icon-192/512.png` (manifest simgeleri), `icon-maskable-512.png`, `splash-*.png` (farklı iPhone boyutları için açılış ekranları; iPhone 15 için `splash-1179x2556.png`). |
| `tools/make_icons.py` | Simgeleri ve açılış ekranlarını yeniden üreten betik (Python + Pillow). Sadece tasarımı değiştirmek istersen gerekir. |
| `tools/Baloo2.ttf` | Simge üretirken kullanılan yazı tipi (SIL Open Font License). Uygulamanın kendisi bunu yüklemez. |
| `.nojekyll` | GitHub Pages'in dosyaları olduğu gibi yayınlaması için boş dosya. |

## Bilgisayarda deneme (Windows 11 + VS Code)

Service worker yalnızca `https://` ya da `http://localhost` üzerinde çalışır; dosyaya çift tıklayarak açarsan çevrimdışı özellik çalışmaz.

1. VS Code'da proje klasörünü aç.
2. Uzantılardan **Live Server**'ı kur → `index.html`'e sağ tıkla → **Open with Live Server**.
   (ya da Python kuruluysa terminalde: `python -m http.server 8000` → tarayıcıda `http://localhost:8000`)
3. Chrome/Edge'de F12 → **Application** → Service Workers bölümünde “activated” görmelisin.
   **Network** sekmesinde “Offline” seçip sayfayı yenile: uygulama yine açılmalı.

## GitHub Pages'te ücretsiz yayınlama

1. github.com → sağ üst **+** → **New repository** → ad: `kelime-macerasi` → **Public** → **Create repository**.
2. Açılan sayfada **uploading an existing file** bağlantısına tıkla.
3. Proje klasörünün **içindeki** her şeyi (index.html, app.js, icons klasörü vb.) sürükleyip bırak → **Commit changes**.
   (`index.html` deponun en üst seviyesinde olmalı, bir alt klasörde değil.)
4. Depoda **Settings → Pages** → *Source*: **Deploy from a branch** → Branch: **main**, klasör: **/ (root)** → **Save**.
5. 1–2 dakika sonra adresin hazır olur: `https://KULLANICI-ADIN.github.io/kelime-macerasi/`

## iPhone'a yükleme

1. iPhone'da **Safari** ile yukarıdaki adresi aç. (Chrome değil; iOS'ta ana ekrana eklemenin en sağlam yolu Safari.)
2. Sayfa açıldıktan sonra birkaç saniye bekle. Altta “Uygulama artık internetsiz de çalışır” yazısı çıkınca bütün dosyalar telefona inmiş demektir.
3. Alttaki **Paylaş** düğmesi (kare ve yukarı ok) → **Ana Ekrana Ekle** → ad “Kelimeler” → **Ekle**.
4. Ana ekrandaki **Kelimeler** simgesine dokun. Uygulama, açılış ekranıyla birlikte tam ekran açılır.

## İnternetsiz kullanım

1. Uygulamayı ana ekrandan **en az bir kez internet varken** aç (2. adımdaki mesajı gördüysen bu tamam).
2. Uçak Modu'nu aç → ana ekrandan uygulamayı aç. Sağ üstte “Çevrimdışı” yazar ve her şey çalışır.
3. İnternet yokken eklediğin terimler ve işaretlerin hemen iPhone'a kaydedilir; uygulamayı kapatıp açınca yerindedir.

**Önemli notlar**
- Veriler, ana ekrandaki uygulamanın kendi deposunda durur. Safari'de açtığın sekmeyle ana ekran uygulamasının verileri **ayrıdır**; çalışmayı hep ana ekran simgesinden yap.
- Ana ekrandan simgeyi silersen veriler de silinir. Önce **Ekle → Yedeği kopyala** ile yedeği Notlar'a yapıştır.
- Ayarlar → Safari → **Geçmişi ve Web Sitesi Verilerini Temizle** de verileri silebilir.

## Güncelleme yapmak

1. Dosyayı VS Code'da değiştir.
2. `service-worker.js` içindeki `CACHE_VERSION = "v1"` değerini `"v2"` yap (her güncellemede bir artır). Yeni bir dosya eklediysen `FILES` listesine de yaz.
3. Değişen dosyaları GitHub'a yükle (depoda **Add file → Upload files**).
4. iPhone'da internet varken uygulamayı aç → “Yeni sürüm hazır” → **Yenile**. Verilerin kaybolmaz.

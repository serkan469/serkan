# Kelime Kartları (PWA)

Bilgisayar ağları ve YBS terimlerini **kilit ekranında ve ana ekranda widget olarak** gösterir. Duvar kâğıdın değişmez.
İlk açılıştan sonra **tamamen internetsiz** çalışır. App Store gerekmez.

iOS'ta web uygulamaları (PWA) widget oluşturamaz. Bu yüzden widget'ı ücretsiz **Scriptable** uygulaması gösterir:
bu uygulama, terim listenden (kendi eklediğin terimler dahil, gizlediklerin hariç) widget kodunu hazırlar, sen kopyalayıp Scriptable'a yapıştırırsın.

- **Widget:** kilit ekranı ve ana ekran önizlemesi, değişim sıklığı (15 dk – 3 saat), "Widget kodunu kopyala", kurulum adımları
- **Terimler:** 223 hazır terim (136 ağ, 87 YBS), arama, Açık/Gizli, kendi terimini ekleme
- **Duvar Kâğıdı (isteğe bağlı):** terim kartlı duvar kâğıdı üretme

## Dosyalar

| Dosya | Ne işe yarar |
|---|---|
| `data/widget.js` | Scriptable widget kodunun şablonu; uygulama terimleri ve sıklığı içine yerleştirir. |
| `index.html` | Tek sayfa: Widget, Terimler, Duvar Kâğıdı sekmeleri ve iPhone ana ekran ayarları. |
| `styles.css` | Görünüm, safe-area boşlukları, alt sekme çubuğu. |
| `scenes.js` | Duvar kâğıdını 1179×2556 (iPhone 15) canvas'a çizer: manzara/fotoğraf + terim kartı. |
| `app.js` | Ayarlar, toplu üretim, paylaşma/kaydetme, terim listesi, service worker kaydı. |
| `db.js` | IndexedDB (yoksa localStorage): ayarlar, fotoğraf, kendi terimlerin, hangi terimden kaç kez üretildiği. |
| `data/terms.js` | Hazır terimler: `[kategori, İngilizce, Türkçe, açıklama]`. |
| `fonts/Baloo2.ttf` | Kart yazı tipi (SIL OFL), yerel dosya. |
| `service-worker.js` | Bütün dosyaları önbelleğe alır; internetsiz açılış. |
| `manifest.json`, `icons/` | PWA kimliği, simgeler ve açılış ekranları. |
| `tools/make_icons.py` | Simgeleri yeniden üreten betik (Python + Pillow). |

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

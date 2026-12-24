# Takım takip

Teknofest takımı için görev panosu. Site GitHub Pages'te yayınlanır, veriler Supabase'de durur.

## Kurulum

1. [supabase.com](https://supabase.com) üzerinde bir proje aç.
2. **SQL Editor**'da `kurulum.sql` dosyasının tamamını bir kez çalıştır. Sonuçta çıkan **takım kodunu** sakla.
3. **Authentication > Sign In / Providers > Email** bölümünde **Confirm email** seçeneğini kapat. (Supabase'in hazır e-posta servisi takım arkadaşlarına onay postası göndermez.)
4. GitHub deposunda **Settings > Pages > Source: GitHub Actions** seç.
5. **Settings > Secrets and variables > Actions > Variables** bölümüne ekle:
   - `SUPABASE_URL`: `https://xxxx.supabase.co`
   - `SUPABASE_KEY`: **publishable** (veya anon) anahtar. Secret / service_role anahtarını asla koyma.
6. **Actions > Siteyi yayınla > Run workflow**. Sonrasında `main` dalına her gönderim siteyi yeniler.

## Kullanım

- Yeni üye siteyi açar, "Katıl" der, takım kodunu girer. Adı Ekip sayfasında önceden ekliyse hesap ona bağlanır.
- Üye Ekip sayfasından silinince erişimi biter. Kodu bildiği için ayrıca kodu yenile: SQL Editor'da `select kod_yenile();`
- Şifresini unutan: Supabase'de **Authentication > Users** içinden hesabı sil, aynı adla yeniden katılsın.
- Yedek: Supabase'de **Table Editor > docs > Export**.

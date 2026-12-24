# Takım takip

Teknofest takımı için görev panosu. Site GitHub Pages'te yayınlanır, veriler Supabase'de durur.

## Kurulum

1. [supabase.com](https://supabase.com) üzerinde bir proje aç.
2. **SQL Editor**'da `kurulum.sql` dosyasının tamamını bir kez çalıştır.
3. **Authentication > Sign In / Providers** bölümünde **Allow new users to sign up** kapalı olsun. Siteye yalnızca yöneticinin açtığı hesaplar girer.
4. GitHub deposunda **Settings > Pages > Source: GitHub Actions** seç.
5. **Settings > Secrets and variables > Actions > Variables** bölümüne ekle:
   - `SUPABASE_URL`: `https://xxxx.supabase.co`
   - `SUPABASE_KEY`: **publishable** (veya anon) anahtar. Secret / service_role anahtarını asla koyma.
6. **Actions > Siteyi yayınla > Run workflow**. Sonrasında `main` dalına her gönderim siteyi yeniler.

## Kullanım

- **Hesap açma:** Supabase'de **Authentication > Users > Add user > Create new user**. E-posta ve şifre yaz, **Auto Confirm User** işaretli olsun, bilgileri kişiye ilet.
- İlk girişte kişi adını yazar. Adı Ekip sayfasında önceden ekliyse hesap ona bağlanır.
- **Erişimi kapatma:** Üyeyi Ekip sayfasından sil. Hesabı tamamen kaldırmak için Supabase'den de sil.
- **Şifresini unutan:** Supabase'den hesabını silip aynı e-postayla yeniden aç, aynı adla girsin.
- **Özet:** Sana atananlar, geciken işler, kişi başına yük ve teslimlerin durumu. "Son 7 günde biten" sayısı, bu sürümden sonra kapatılan görevleri sayar.
- **Takvim:** Görevi başka güne sürükleyince son tarihi değişir.
- **Alt görev ve etiket:** Görevin penceresinden eklenir. Arama (⌘K / Ctrl K) etiketlere de bakar.
- Yedek: Supabase'de **Table Editor > docs > Export**.

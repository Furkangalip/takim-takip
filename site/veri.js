// Giriş ekranı ve Supabase bağlantısı. Sayfa buradan yalnızca { db, me } alır.
window.Veri = (() => {
  const $ = q => document.querySelector(q);
  const c = window.TAKIM || {};
  const sb = c.url && c.key && window.supabase ? window.supabase.createClient(c.url, c.key) : null;
  const HATA = [[/kod_yanlis/, 'Takım kodu yanlış.'], [/ad_yanlis/, 'Adını ve soyadını yaz.'], [/invalid login/i, 'E-posta veya şifre yanlış.'],
    [/already registered/i, 'Bu e-postayla hesap var, giriş yap.'], [/not confirmed/i, 'Önce e-postana gelen onay bağlantısına tıkla.'],
    [/password/i, 'Şifre en az 8 karakter olmalı.'], [/fetch|network|load failed/i, 'İnternet bağlantısı yok.'], [/rate|too many/i, 'Çok fazla deneme oldu, biraz sonra tekrar dene.']];
  const anlat = e => HATA.find(([r]) => r.test(e?.message || ''))?.[1] || 'Bir sorun oldu, tekrar dene.';
  const at = r => { if (r.error) throw r.error; return r.data; };

  // mod: giris | yeni (hesap aç ve katıl) | katil (hesap var, takımda değil)
  const form = mod => new Promise(tamam => {
    const g = $('#giris');
    const ciz = () => {
      const alan = (id, ad, tip, ek) => `<label>${ad}<input id="${id}" type="${tip}" required ${ek}></label>`;
      g.innerHTML = `<form><h1>Takım takip</h1><p>${{ giris: 'Hesabınla giriş yap.', yeni: 'Hesap aç ve takıma katıl.', katil: 'Bu hesap henüz takımda değil.' }[mod]}</p>`
        + (mod !== 'giris' ? alan('g-ad', 'Ad soyad', 'text', 'maxlength="60" autocomplete="name"') : '')
        + (mod !== 'katil' ? alan('g-eposta', 'E-posta', 'email', 'autocomplete="email"') + alan('g-sifre', 'Şifre', 'password', `minlength="8" autocomplete="${mod === 'yeni' ? 'new' : 'current'}-password"`) : '')
        + (mod !== 'giris' ? alan('g-kod', 'Takım kodu', 'text', 'autocomplete="off" autocapitalize="off" spellcheck="false"') : '')
        + `<p class="err" role="alert"></p><button class="go">${mod === 'giris' ? 'Giriş yap' : 'Katıl'}</button>`
        + `<button type="button" class="no">${{ giris: 'İlk kez mi giriyorsun? Katıl', yeni: 'Hesabım var, giriş yap', katil: 'Çıkış yap' }[mod]}</button></form>`;
      g.hidden = false; document.body.classList.add('kapali');
      g.querySelector('input').focus();
      g.querySelector('.no').onclick = async () => { if (mod === 'katil') { await sb.auth.signOut(); mod = 'giris'; } else mod = mod === 'giris' ? 'yeni' : 'giris'; ciz(); };
      g.querySelector('form').onsubmit = async e => {
        e.preventDefault(); e.stopPropagation();
        const b = g.querySelector('.go'), hata = g.querySelector('.err'), v = i => $('#' + i)?.value.trim(); b.disabled = true; hata.textContent = '';
        const ad = v('g-ad'), kod = v('g-kod');
        try {
          if (mod !== 'katil') {
            const kim = { email: v('g-eposta'), password: $('#g-sifre').value };
            const d = at(mod === 'yeni' ? await sb.auth.signUp(kim) : await sb.auth.signInWithPassword(kim));
            if (!d.session) { hata.textContent = 'E-postana gelen onay bağlantısına tıkla, sonra giriş yap.'; return; }
          }
          if (kod) { try { at(await sb.rpc('katil', { p_kod: kod, p_ad: ad })); } catch (x) { mod = 'katil'; ciz(); $('#g-ad').value = ad; g.querySelector('.err').textContent = anlat(x); return; } }
          const me = await uyelik();
          if (!me) { mod = 'katil'; ciz(); return; }
          g.hidden = true; g.innerHTML = ''; document.body.classList.remove('kapali'); tamam(me);
        } catch (x) { hata.textContent = anlat(x); } finally { b.disabled = false; }
      };
    };
    ciz();
  });
  const uyelik = async () => at(await sb.rpc('uye_mi')) ? at(await sb.from('uyelik').select('person_id'))[0]?.person_id || 0 : 0;

  const depo = () => {
    const satir = new Map(), silinen = new Map(), dinleyen = []; let hazir = false, okuyor = null;
    const kol = p => p.split('/')[0];
    const haber = k => { if (hazir) for (const d of dinleyen) if (d.k === k) d.f({ docs: [...satir].filter(([p]) => kol(p) === k).map(([p, r]) => ({ id: p.split('/')[1], exists: true, data: () => structuredClone(r.data) })), metadata: { fromCache: false } }); };
    const koy = r => { if ((satir.get(r.path)?.rev || 0) >= r.rev || (silinen.get(r.path) || 0) >= r.rev) return false; satir.set(r.path, r); return true; };
    const sil = p => { const r = satir.get(p); silinen.set(p, r?.rev || silinen.get(p) || 0); return satir.delete(p); };
    const oku = () => okuyor ||= (async () => {
      const once = new Map(satir), hepsi = [];
      for (let i = 0; ; i += 1000) { const s = at(await sb.from('docs').select('path,data,rev').order('path').range(i, i + 999)); hepsi.push(...s); if (s.length < 1000) break; }
      const degisen = new Set(), var_ = new Set(hepsi.map(r => r.path));
      for (const r of hepsi) if (koy(r)) degisen.add(kol(r.path));
      for (const [p, r] of once) if (!var_.has(p) && satir.get(p) === r) { sil(p); degisen.add(kol(p)); }
      if (!hazir) { hazir = true; for (const k of new Set(dinleyen.map(d => d.k))) haber(k); } else degisen.forEach(haber);
    })().finally(() => okuyor = null);
    const dene = () => oku().catch(() => { if (!hazir) setTimeout(dene, 5000); });
    sb.channel('docs').on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, e => {
      if (e.eventType === 'DELETE') { if (e.old?.path && sil(e.old.path)) haber(kol(e.old.path)); } else if (e.new?.path && koy(e.new)) haber(kol(e.new.path));
    }).subscribe(d => { if (d === 'SUBSCRIBED') dene(); });
    dene();
    addEventListener('online', dene); addEventListener('visibilitychange', () => { if (!document.hidden) dene(); });
    setInterval(() => { if (!document.hidden) dene(); }, 60000);

    const yolla = async is => { let r; try { r = await is; } catch { throw { code: 'unavailable' }; } if (r.error) throw { code: !r.status || r.status >= 500 || [401, 408, 429].includes(r.status) ? 'unavailable' : 'reddedildi' }; return r.data; };
    const yazildi = r => { if (koy(r)) haber(kol(r.path)); };
    return {
      collection: k => ({ onSnapshot: f => { dinleyen.push({ k, f }); if (hazir) haber(k); } }),
      doc: p => ({
        set: async b => yazildi((await yolla(sb.from('docs').upsert({ path: p, data: b }).select('path,data,rev')))[0]),
        update: async b => { const r = await yolla(sb.rpc('yaz', { p_path: p, p_alanlar: b })); if (!r?.length) throw { code: 'reddedildi' }; yazildi(r[0]); },
        delete: async () => { await yolla(sb.from('docs').delete().eq('path', p)); if (sil(p)) haber(kol(p)); },
      }),
    };
  };

  return {
    async baglan() {
      if (!sb) return null;
      const { data } = await sb.auth.getSession();
      let me = data.session ? await uyelik() : 0;
      if (!me) me = await form(data.session ? 'katil' : 'giris');
      sb.auth.onAuthStateChange(o => { if (o === 'SIGNED_OUT') location.reload(); });
      return { db: depo(), me };
    },
    cikis: () => sb.auth.signOut({ scope: 'local' }),
  };
})();

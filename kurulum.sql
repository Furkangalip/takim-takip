-- Takım takip: Supabase > SQL Editor'a yapıştırıp bir kez çalıştırın.
-- Sonuçta görünen takım kodunu takım arkadaşlarınızla paylaşın.
begin;

create table public.docs (
  path text primary key check (path ~ '^(tasks|people|reports|past|meta)/[A-Za-z0-9_-]{1,40}$'),
  data jsonb not null check (jsonb_typeof(data) = 'object' and length(data::text) < 50000),
  rev  bigint not null default 0
);
create sequence public.docs_rev;

create function public.docs_rev_yaz() returns trigger language plpgsql security definer set search_path = '' as $$
begin new.rev := nextval('public.docs_rev'); return new; end $$;
create trigger docs_rev before insert or update on public.docs for each row execute function public.docs_rev_yaz();

create table public.uyelik (
  user_id   uuid primary key references auth.users on delete cascade,
  person_id bigint not null unique
);
create table public.takim_kodu (tek boolean primary key default true check (tek), ozet text not null);

-- Üye: hesabı ekipteki bir kişiye bağlı olan. Kişi ekipten silinince erişimi de biter.
create function public.uye_mi() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.uyelik u join public.docs d on d.path = 'people/' || u.person_id where u.user_id = auth.uid())
$$;

create function public.sade(t text) returns text language sql immutable set search_path = '' as $$
  select lower(translate(regexp_replace(trim(t), '\s+', ' ', 'g'), 'Iİ', 'ıi'))
$$;

-- Takım koduyla katılma. Aynı adla eklenmiş ve henüz sahipsiz kişi varsa hesap ona bağlanır.
create function public.katil(p_kod text, p_ad text) returns bigint language plpgsql security definer set search_path = '' as $$
declare v_ad text := regexp_replace(trim(coalesce(p_ad, '')), '\s+', ' ', 'g'); v_id bigint; v_takim text;
begin
  if auth.uid() is null then raise exception 'giris_yok'; end if;
  if public.uye_mi() then return (select person_id from public.uyelik where user_id = auth.uid()); end if;
  if not exists (select 1 from public.takim_kodu where ozet = encode(sha256(convert_to(lower(trim(coalesce(p_kod, ''))), 'UTF8')), 'hex')) then raise exception 'kod_yanlis'; end if;
  if length(v_ad) not between 2 and 60 then raise exception 'ad_yanlis'; end if;
  perform pg_advisory_xact_lock(7201);
  select substr(d.path, 8)::bigint into v_id from public.docs d
    where d.path ~ '^people/[0-9]{1,16}$' and public.sade(d.data->>'name') = public.sade(v_ad)
      and not exists (select 1 from public.uyelik u where 'people/' || u.person_id = d.path)
    order by d.path limit 1;
  if v_id is null then
    v_id := (extract(epoch from clock_timestamp()) * 1000000)::bigint;
    select data->'teams'->>0 into v_takim from public.docs where path = 'meta/main';
    insert into public.docs (path, data) values ('people/' || v_id, jsonb_build_object('id', v_id, 'name', v_ad, 'team', coalesce(v_takim, 'Yazılım')));
  end if;
  insert into public.uyelik values (auth.uid(), v_id) on conflict (user_id) do update set person_id = excluded.person_id;
  return v_id;
end $$;

-- Sadece verilen alanları değiştirir; kayıt silinmişse satır dönmez.
create function public.yaz(p_path text, p_alanlar jsonb) returns setof public.docs language sql security invoker set search_path = '' as $$
  update public.docs set data = data || p_alanlar where path = p_path returning *
$$;

-- Yeni kod üretir, eskisi geçersiz olur. Yalnızca SQL Editor'dan: select kod_yenile();
create function public.kod_yenile() returns text language plpgsql security definer set search_path = '' as $$
declare v text := substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 12) || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
begin
  insert into public.takim_kodu (ozet) values (encode(sha256(convert_to(v, 'UTF8')), 'hex')) on conflict (tek) do update set ozet = excluded.ozet;
  return v;
end $$;

alter table public.docs enable row level security;
alter table public.uyelik enable row level security;
alter table public.takim_kodu enable row level security;
create policy uyeler on public.docs for all to authenticated using ((select public.uye_mi())) with check ((select public.uye_mi()));
create policy kendi on public.uyelik for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.docs, public.uyelik, public.takim_kodu from public, anon, authenticated;
revoke all on sequence public.docs_rev from public, anon, authenticated;
revoke all on function public.docs_rev_yaz(), public.uye_mi(), public.sade(text), public.katil(text, text), public.yaz(text, jsonb), public.kod_yenile() from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant select on public.uyelik to authenticated;
grant execute on function public.uye_mi(), public.katil(text, text), public.yaz(text, jsonb) to authenticated;

alter publication supabase_realtime add table public.docs;
insert into public.docs (path, data) values ('meta/main', '{"teams":["Yazılım","Elektronik","Mekanik"],"miles":[]}');
commit;

select public.kod_yenile() as takim_kodu;

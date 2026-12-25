-- 慢半拍茶鋪：在 Supabase 的 SQL Editor 整份貼上執行一次。可以重複執行。
-- 設計：資料表全部鎖住，玩家只能透過下面的函式寫入或讀取，讀不到別人的存檔和意見。

create table if not exists public.tea_visits (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  visitor uuid not null
);
create table if not exists public.tea_plays (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  visitor uuid not null,
  event text not null check (event in ('open','close')),
  day int not null check (day between 1 and 9999)
);
create table if not exists public.tea_scores (
  visitor uuid not null,
  day int not null check (day between 1 and 9999),
  nick text not null check (char_length(nick) between 1 and 12),
  net int not null,
  avg int not null check (avg between 0 and 100),
  cups int not null check (cups between 1 and 60),
  created_at timestamptz not null default now(),
  primary key (visitor, day)
);
create table if not exists public.tea_saves (
  code_hash text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.tea_feedback (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  visitor uuid not null,
  rating int not null check (rating between 1 and 5),
  message text not null check (char_length(message) <= 1000),
  day int
);
create index if not exists tea_visits_visitor on public.tea_visits (visitor, created_at);
create index if not exists tea_plays_visitor on public.tea_plays (visitor, created_at);
create index if not exists tea_scores_net on public.tea_scores (net desc);
create index if not exists tea_feedback_visitor on public.tea_feedback (visitor, created_at);

alter table public.tea_visits enable row level security;
alter table public.tea_plays enable row level security;
alter table public.tea_scores enable row level security;
alter table public.tea_saves enable row level security;
alter table public.tea_feedback enable row level security;
revoke all on public.tea_visits, public.tea_plays, public.tea_scores, public.tea_saves, public.tea_feedback from anon, authenticated;

-- 進站：同一個瀏覽器 30 分鐘內只算一次，回傳總進站數
create or replace function public.tea_visit(p_visitor uuid) returns bigint
language plpgsql security definer set search_path = '' as $$
begin
  if p_visitor is null then raise exception 'bad visitor'; end if;
  if not exists (select 1 from public.tea_visits where visitor = p_visitor and created_at > now() - interval '30 minutes') then
    insert into public.tea_visits (visitor) values (p_visitor);
  end if;
  return (select count(*) from public.tea_visits);
end $$;

-- 遊玩紀錄：開店、打烊
create or replace function public.tea_play(p_visitor uuid, p_event text, p_day int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.tea_plays where visitor = p_visitor and created_at > now() - interval '1 hour') >= 60 then return; end if;
  insert into public.tea_plays (visitor, event, day) values (p_visitor, p_event, p_day);
end $$;

-- 排行榜：擋掉不可能的數字（自創飲料最貴 9999，再加小費和當天獎金）
create or replace function public.tea_submit_score(p_visitor uuid, p_nick text, p_day int, p_net int, p_avg int, p_cups int) returns void
language plpgsql security definer set search_path = '' as $$
declare n text := btrim(regexp_replace(coalesce(p_nick, ''), '[[:cntrl:]<>]', '', 'g'));
begin
  if char_length(n) not between 1 and 12 then raise exception 'bad nick'; end if;
  if p_net is null or p_cups is null or p_net > p_cups::bigint * 10100 + 3000 or p_net < -5000 then raise exception 'bad score'; end if;
  insert into public.tea_scores (visitor, day, nick, net, avg, cups) values (p_visitor, p_day, n, p_net, p_avg, p_cups)
  on conflict (visitor, day) do update set nick = excluded.nick,
    net = greatest(public.tea_scores.net, excluded.net),
    avg = case when excluded.net > public.tea_scores.net then excluded.avg else public.tea_scores.avg end,
    cups = case when excluded.net > public.tea_scores.net then excluded.cups else public.tea_scores.cups end;
end $$;

-- 每位玩家只取最好的一天，前 20 名
create or replace function public.tea_leaderboard(p_visitor uuid default null)
returns table (nick text, day int, net int, avg int, cups int, me boolean)
language sql stable security definer set search_path = '' as $$
  select b.nick, b.day, b.net, b.avg, b.cups, coalesce(b.visitor = p_visitor, false) from (
    select distinct on (s.visitor) s.* from public.tea_scores s order by s.visitor, s.net desc, s.avg desc
  ) b order by b.net desc, b.avg desc, b.created_at limit 20
$$;

-- 雲端存檔：用 16 碼存檔代碼，資料庫只留雜湊值，不存代碼本身
create or replace function public.tea_save(p_code text, p_data jsonb) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare t timestamptz := now();
begin
  if p_code is null or p_code !~ '^[A-HJ-NP-Z2-9]{16}$' then raise exception 'bad code'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 4096 then raise exception 'bad data'; end if;
  insert into public.tea_saves (code_hash, data, updated_at) values (encode(sha256(convert_to(p_code, 'UTF8')), 'hex'), p_data, t)
  on conflict (code_hash) do update set data = excluded.data, updated_at = t;
  return t;
end $$;
create or replace function public.tea_load(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select data from public.tea_saves where code_hash = encode(sha256(convert_to(coalesce(p_code, ''), 'UTF8')), 'hex')
$$;

-- 意見回饋：每人每天最多 5 則
create or replace function public.tea_send_feedback(p_visitor uuid, p_rating int, p_message text, p_day int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.tea_feedback where visitor = p_visitor and created_at > now() - interval '1 day') >= 5 then raise exception 'too many'; end if;
  insert into public.tea_feedback (visitor, rating, message, day) values (p_visitor, p_rating, btrim(coalesce(p_message, '')), p_day);
end $$;

revoke execute on function public.tea_visit(uuid), public.tea_play(uuid, text, int), public.tea_submit_score(uuid, text, int, int, int, int), public.tea_leaderboard(uuid), public.tea_save(text, jsonb), public.tea_load(text), public.tea_send_feedback(uuid, int, text, int) from public;
grant execute on function public.tea_visit(uuid), public.tea_play(uuid, text, int), public.tea_submit_score(uuid, text, int, int, int, int), public.tea_leaderboard(uuid), public.tea_save(text, jsonb), public.tea_load(text), public.tea_send_feedback(uuid, int, text, int) to anon, authenticated;

-- 給店長看的每日統計（只有你在後台看得到）
create or replace view public.tea_daily_stats with (security_invoker = true) as
select d.date,
  (select count(*) from public.tea_visits v where (v.created_at at time zone 'Asia/Taipei')::date = d.date) as visits,
  (select count(distinct visitor) from public.tea_visits v where (v.created_at at time zone 'Asia/Taipei')::date = d.date) as visitors,
  (select count(*) from public.tea_plays p where p.event = 'open' and (p.created_at at time zone 'Asia/Taipei')::date = d.date) as shops_opened,
  (select count(*) from public.tea_plays p where p.event = 'close' and (p.created_at at time zone 'Asia/Taipei')::date = d.date) as days_finished,
  (select max(day) from public.tea_plays p where (p.created_at at time zone 'Asia/Taipei')::date = d.date) as furthest_day
from (select distinct (created_at at time zone 'Asia/Taipei')::date as date from public.tea_visits) d order by d.date desc;
revoke all on public.tea_daily_stats from anon, authenticated;

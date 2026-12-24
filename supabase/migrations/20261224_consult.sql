-- 전문가 상담(2026-12-24): 30분 예약 결제 + 채팅 기록. 통화 녹음은 글자로 바꿔 같은 채팅에 남긴다(kind = 'call').
-- 서버(functions/api/consult.js · functions/api/commerce/consult-admin.js)만 service_role 키로 읽고 쓴다.
-- 예약이 살아 있는지는 주문 상태로 판단한다(결제 완료 또는 30분 안 된 결제 대기). 죽은 예약은 released = true 로 바꿔 시간을 다시 연다.
create table if not exists public.consult_bookings (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,   -- 탈퇴하면 상담 기록도 지운다
  order_id          text not null unique,
  slot_at           timestamptz not null,
  mode              text not null default 'phone' check (mode in ('phone','chat')),
  started_at        timestamptz,                  -- 원장이 '상담 시작'을 누른 시각(안 누르면 예약 시각부터 30분)
  end_at            timestamptz,                  -- 연장한 경우의 끝 시각
  end_notified_at   timestamptz,                  -- 끝 알림을 채팅방에 남긴 시각
  name              text not null default '' check (char_length(name) <= 30),
  phone       text not null default '',               -- 상담 시간에 원장이 거는 번호(숫자만)
  question          text not null default '' check (char_length(question) <= 1000),
  birth             jsonb,
  consent_at        timestamptz not null,
  released          boolean not null default false,
  done_at           timestamptz,
  notified_admin_at timestamptz,
  notified_user_at  timestamptz,
  reminded_day_at   timestamptz,                  -- 하루 전 알림을 보낸 시각
  reminded_soon_at  timestamptz,                  -- 10분 전 알림을 보낸 시각
  notified_call_at  timestamptz,                  -- 상담방 링크 알림톡을 보낸 시각
  created_at        timestamptz not null default now()
);
-- 같은 시간에는 살아 있는 예약 하나만
create unique index if not exists consult_bookings_slot_idx on public.consult_bookings (slot_at) where not released;
create index if not exists consult_bookings_user_idx on public.consult_bookings (user_id, slot_at desc);

create table if not exists public.consult_messages (
  id          bigserial primary key,
  booking_id  uuid not null references public.consult_bookings(id) on delete cascade,
  sender      text not null check (sender in ('user','advisor','system')),
  kind        text not null default 'text' check (kind in ('text','call')),
  body        text not null check (char_length(body) between 1 and 4000),
  call_id     text,                                   -- 같은 통화에서 나온 줄 묶음
  created_at  timestamptz not null default now()
);
create index if not exists consult_messages_booking_idx on public.consult_messages (booking_id, id);

-- 연장 결제(30분). 결제가 끝난 것을 서버가 확인하면 applied_at 을 채우고 상담 끝 시각을 늘린다
create table if not exists public.consult_extensions (
  order_id    text primary key,
  booking_id  uuid not null references public.consult_bookings(id) on delete cascade,
  applied_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists consult_extensions_booking_idx on public.consult_extensions (booking_id);
alter table public.consult_extensions enable row level security;
revoke all on public.consult_extensions from anon, authenticated;

-- 앱 안 음성 통화 연결 정보(원장이 걸고 손님이 받는다). 소리는 저장하지 않는다
create table if not exists public.consult_calls (
  id           uuid primary key default gen_random_uuid(),
  booking_id   uuid not null references public.consult_bookings(id) on delete cascade,
  offer        text not null check (char_length(offer) <= 20000),
  answer       text check (char_length(answer) <= 20000),
  ended_at     timestamptz,
  created_at   timestamptz not null default now()
);
create index if not exists consult_calls_booking_idx on public.consult_calls (booking_id, created_at desc);
alter table public.consult_calls enable row level security;
revoke all on public.consult_calls from anon, authenticated;

alter table public.consult_bookings enable row level security;
alter table public.consult_messages enable row level security;
revoke all on public.consult_bookings, public.consult_messages from anon, authenticated;
revoke all on sequence public.consult_messages_id_seq from anon, authenticated;

-- 보관 기간: 상담 시각부터 3년(분쟁 대비), 지나면 매일 새벽 파기(메시지는 함께 지워진다)
create extension if not exists pg_cron;
create or replace function public.consult_purge() returns integer
language plpgsql security definer set search_path = public as $$
declare n int := 0;
begin
  delete from consult_bookings where slot_at < now() - interval '3 years';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.consult_purge() from public, anon, authenticated;
select cron.schedule('consult-purge', '40 18 * * *', $$select public.consult_purge();$$);

-- 하루 전·10분 전 알림: 5분마다 확인한다. 비밀값은 이미 있는 Vault 'cron_secret'(Cloudflare Secret CRON_SECRET 과 같은 값)
create extension if not exists pg_net;
select cron.unschedule('consult-remind') where exists (select 1 from cron.job where jobname = 'consult-remind');
select cron.schedule('consult-remind', '*/5 * * * *', $cron$
  select net.http_post(
    url := 'https://mantrafortune.com/api/commerce/consult-remind',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-key', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
$cron$);

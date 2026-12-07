-- 쿠폰(2026-12-08). 서버(functions/_coupons.js)만 service_role 키로 읽고 쓴다.
-- 흐름: 관리자가 코드 생성(관리자 결제·상품 탭 '쿠폰') → 손님이 구매 창에 코드 입력 → 주문 만들 때 서버가 확인·금액 계산(브라우저 금액 안 믿음)
--   → 사용 기록 '예약'(30분) → 결제 완료(권한 넣을 때) '사용'으로 바꿈. 무료 쿠폰(100%)은 결제창 없이 바로 '사용'.
--   예약은 30분이 지나면 한도 계산에서 빠진다(결제창을 닫은 손님의 몫이 묶이지 않게).
create table if not exists public.commerce_coupons (
  code        text primary key check (code ~ '^[A-Z0-9-]{4,24}$'),
  kind        text not null check (kind in ('free','percent','amount')),
  value       integer not null default 0 check (value >= 0),             -- percent: 1~100, amount: 원, free: 0
  products    text[],                                                    -- 쓸 수 있는 상품 id(비우면 전체)
  starts_at   timestamptz,
  ends_at     timestamptz,
  max_uses    integer check (max_uses is null or max_uses > 0),          -- 전체 사용 한도(비우면 무제한)
  per_user    integer not null default 1 check (per_user > 0),           -- 한 사람이 쓸 수 있는 횟수
  active      boolean not null default true,
  memo        text check (memo is null or char_length(memo) <= 80),
  batch       text,                                                      -- 여러 장 한 번에 만든 묶음 이름
  created_by  text,
  created_at  timestamptz not null default now()
);
create index if not exists commerce_coupons_batch_idx on public.commerce_coupons (batch, created_at desc);

create table if not exists public.commerce_coupon_uses (
  id          bigserial primary key,
  code        text not null references public.commerce_coupons(code) on delete cascade,
  user_id     uuid not null,
  order_id    text not null unique,
  status      text not null default 'reserved' check (status in ('reserved','used','released')),
  created_at  timestamptz not null default now(),
  used_at     timestamptz
);
create index if not exists commerce_coupon_uses_code_idx on public.commerce_coupon_uses (code, status);
create index if not exists commerce_coupon_uses_user_idx on public.commerce_coupon_uses (user_id, code);

-- 주문에 쿠폰 칸: 정가·할인 금액·쿠폰 코드(amount 는 지금처럼 실제 결제 금액)
alter table public.commerce_orders add column if not exists list_amount integer check (list_amount is null or list_amount >= 0);
alter table public.commerce_orders add column if not exists discount integer check (discount is null or discount >= 0);
alter table public.commerce_orders add column if not exists coupon_code text;

alter table public.commerce_coupons enable row level security;
alter table public.commerce_coupon_uses enable row level security;
revoke all on public.commerce_coupons from anon, authenticated;
revoke all on public.commerce_coupon_uses from anon, authenticated;
revoke all on sequence public.commerce_coupon_uses_id_seq from anon, authenticated;

-- 예약: 쿠폰 줄을 잠그고 한도를 센 뒤 사용 기록을 넣는다(마지막 1장을 두 사람이 동시에 쓰지 않게).
-- 같은 회원이 같은 코드로 전에 해 둔 예약(결제창을 닫은 주문)은 풀고 새로 예약한다.
-- 반환: 'ok' | 'not-found' | 'inactive' | 'not-started' | 'expired' | 'already-used' | 'sold-out'
create or replace function public.coupon_reserve(p_code text, p_user uuid, p_order text, p_hold_min integer default 30)
returns text language plpgsql security definer set search_path = public as $$
declare c public.commerce_coupons; n integer; mine integer;
begin
  select * into c from public.commerce_coupons where code = p_code for update;
  if not found then return 'not-found'; end if;
  if not c.active then return 'inactive'; end if;
  if c.starts_at is not null and now() < c.starts_at then return 'not-started'; end if;
  if c.ends_at is not null and now() >= c.ends_at then return 'expired'; end if;
  update public.commerce_coupon_uses set status = 'released' where code = p_code and user_id = p_user and status = 'reserved';
  select count(*) into mine from public.commerce_coupon_uses where code = p_code and user_id = p_user and status = 'used';
  if mine >= c.per_user then return 'already-used'; end if;
  if c.max_uses is not null then
    select count(*) into n from public.commerce_coupon_uses
      where code = p_code and (status = 'used' or (status = 'reserved' and created_at > now() - make_interval(mins => p_hold_min)));
    if n >= c.max_uses then return 'sold-out'; end if;
  end if;
  insert into public.commerce_coupon_uses (code, user_id, order_id, status) values (p_code, p_user, p_order, 'reserved');
  return 'ok';
end $$;
revoke all on function public.coupon_reserve(text, uuid, text, integer) from public, anon, authenticated;
grant execute on function public.coupon_reserve(text, uuid, text, integer) to service_role;

-- 무료 쿠폰 주문(0원)을 받도록 금액 규칙 완화: 0원은 쿠폰 주문만(2026-12-08 운영 적용)
alter table public.commerce_orders drop constraint if exists commerce_orders_amount_check;
alter table public.commerce_orders add constraint commerce_orders_amount_check check (amount >= 0 and (amount > 0 or coupon_code is not null));

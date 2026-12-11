-- 후기 쓰면 할인 쿠폰 자동 지급(2026-12-11). 서버(functions/_review-coupon.js)만 service_role 키로 읽고 쓴다.
-- 먼저 적용돼 있어야 하는 것: 20261208_commerce_coupons.sql(쿠폰 표·coupon_reserve), 20261209_reading_reviews.sql(후기 표)
-- 1) 쿠폰에 '주인' 칸: 비어 있으면 지금처럼 누구나, 차 있으면 그 회원만 쓸 수 있다(후기 보상 쿠폰)
alter table public.commerce_coupons add column if not exists owner_id uuid;
create index if not exists commerce_coupons_owner_idx on public.commerce_coupons (owner_id) where owner_id is not null;

-- 2) 지급 기록: 회원 1명당 1줄(기본 키) → 같은 회원이 후기를 여러 번 써도, 동시에 두 번 눌러도 쿠폰은 한 장
create table if not exists public.review_coupon_grants (
  user_id     uuid primary key,
  review_id   bigint references public.reading_reviews(id) on delete set null,
  world       text,
  code        text not null unique,
  percent     integer not null check (percent between 1 and 99),
  product_id  text,                -- 할인 받는 주제(무작위로 고른 상품 id)
  ends_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists review_coupon_grants_created_idx on public.review_coupon_grants (created_at desc);
alter table public.review_coupon_grants enable row level security;
revoke all on public.review_coupon_grants from anon, authenticated;

-- 3) 예약 함수에 '주인' 확인 추가(주인이 있는 쿠폰을 다른 회원이 쓰면 'not-yours'). 나머지는 20261208 그대로
create or replace function public.coupon_reserve(p_code text, p_user uuid, p_order text, p_hold_min integer default 30)
returns text language plpgsql security definer set search_path = public as $$
declare c public.commerce_coupons; n integer; mine integer;
begin
  select * into c from public.commerce_coupons where code = p_code for update;
  if not found then return 'not-found'; end if;
  if not c.active then return 'inactive'; end if;
  if c.owner_id is not null and c.owner_id <> p_user then return 'not-yours'; end if;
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

-- 주제별 후기(2026-12-09). 상세풀이 각 주제의 마지막 장 끝에서 남기는 선택 후기(별점 1~5 + 한 줄~짧은 글).
-- 서버(functions/api/review.js)만 service_role 키로 쓰고, 관리자 화면(결제·상품 → 후기)이 functions/api/commerce/review-admin.js 로 읽는다.
-- 회원이면 user_id 를 남기고, 비회원도 남길 수 있다(접속 주소별 하루 한도는 KV). 이름·생일·사주는 저장하지 않는다.
create table if not exists public.reading_reviews (
  id          bigserial primary key,
  user_id     uuid references auth.users(id) on delete set null,
  world       text not null check (world ~ '^w[0-9]{1,2}$'),
  world_name  text not null default '' check (char_length(world_name) <= 40),
  rating      smallint not null check (rating between 1 and 5),
  body        text not null default '' check (char_length(body) <= 1000),
  owned       boolean not null default false,   -- 쓴 때 그 주제를 산 상태였는지(서버가 확인한 값)
  hidden      boolean not null default false,   -- 관리자가 숨김
  created_at  timestamptz not null default now()
);
create index if not exists reading_reviews_created_idx on public.reading_reviews (created_at desc);
create index if not exists reading_reviews_world_idx on public.reading_reviews (world, created_at desc);

alter table public.reading_reviews enable row level security;
revoke all on public.reading_reviews from anon, authenticated;
revoke all on sequence public.reading_reviews_id_seq from anon, authenticated;

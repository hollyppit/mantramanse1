-- 2026-12-31 전문가 상담 기록 보관 기간 3년 → 1년 이내. 매일 새벽 파기라 364일로 잡아 1년을 넘기지 않는다(메시지는 함께 지워진다).
create or replace function public.consult_purge() returns integer
language plpgsql security definer set search_path = public as $$
declare n int := 0;
begin
  delete from consult_bookings where slot_at < now() - interval '364 days';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.consult_purge() from public, anon, authenticated;

-- 궁합 이용권 남은 횟수 부분 환불(2026-12-07): 주문별 실제 환불 금액.
-- 부분 환불(status 'partial_canceled')은 이 칸에 돌려준 금액을, 전액 취소는 결제 금액을 적는다. 예전 취소 주문은 비어 있다(= 결제 금액 전액).
-- 코드는 이 칸이 없어도 동작한다(없으면 칸을 빼고 다시 읽고 쓰며, 금액은 cancel_reason 끝 '· N원 환불'에도 남는다).
alter table public.commerce_orders add column if not exists canceled_amount integer check (canceled_amount is null or canceled_amount >= 0);
-- 되돌리기: alter table public.commerce_orders drop column if exists canceled_amount;

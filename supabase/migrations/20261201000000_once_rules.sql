-- Задание 23: правила «только один раз» / «только один» — в базе, а не только на странице.
-- Полный список и где каждое обеспечено: docs/once-rules.md

-- ============ 1. Один номер телефона — один ученик у преподавателя ============
-- Раньше был обычный индекс: два ученика с одним номером спокойно сохранялись,
-- а вход по ссылке (student_lookup, limit 1) молча выбирал одного из них — сдача могла уйти не тому.
do $$
declare dup text;
begin
  select string_agg(full_name || ' (' || phone || ')', ', ') into dup
  from (
    select s.full_name, s.phone,
           count(*) over (partition by s.owner_id, s.phone_digits) as n
    from public.students s where s.phone_digits is not null
  ) t where n > 1;
  if dup is not null then
    raise exception 'Сначала исправьте повторяющиеся номера у учеников: %', dup;
  end if;
end $$;

drop index if exists public.students_owner_id_phone_digits_idx;
create unique index students_owner_phone_once
  on public.students (owner_id, phone_digits)
  where phone_digits is not null;

-- ============ 2. Код ссылки задаётся один раз ============
-- Ссылка уже ушла ученикам в WhatsApp: если код поменять, все отправленные ссылки сломаются.
create or replace function public.keep_public_code()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.public_code is distinct from old.public_code then
    raise exception 'Код ссылки задания нельзя менять после создания';
  end if;
  return new;
end;
$$;
revoke execute on function public.keep_public_code() from public, anon, authenticated;

drop trigger if exists assignments_keep_public_code on public.assignments;
create trigger assignments_keep_public_code
  before update of public_code on public.assignments
  for each row execute function public.keep_public_code();

-- ============ 3. «Проверено» — ровно одна отметка времени проверки ============
-- Раньше только код страницы ставил checked_at вместе со статусом и сбрасывал при «Отменить».
-- Теперь база не даст «проверено» без даты проверки или дату проверки у непроверенной работы.
update public.submissions set checked_at = coalesce(checked_at, now()) where status = 'checked';
update public.submissions set checked_at = null where status = 'submitted';

alter table public.submissions
  add constraint submissions_checked_once
  check ((status = 'checked') = (checked_at is not null));

-- Шаг 1 плана: телефон ученика (для входа в задание по ссылке) и дата «в потоке с»

alter table public.students
  add column phone text,
  add column joined_on date not null default current_date;

-- Старым ученикам «в потоке с» = дата, когда их добавили
update public.students set joined_on = created_at::date;

-- Номер только цифрами в одном виде: «+7 701…», «8701…» и «7701…» дают одно и то же.
-- По этому полю сервер будет искать ученика, когда он откроет задание.
alter table public.students
  add column phone_digits text generated always as (
    case
      when regexp_replace(coalesce(phone, ''), '\D', '', 'g') ~ '^8\d{10}$'
        then '7' || substr(regexp_replace(phone, '\D', '', 'g'), 2)
      else nullif(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), '')
    end
  ) stored;

create index on public.students (owner_id, phone_digits);

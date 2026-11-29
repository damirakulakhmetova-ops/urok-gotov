# Правила «только один раз» и «только один»

Источник: `docs/spec-key-feature.md` (разделы 3, 4, 7, 8). Проверено 29.11.2026 по всем миграциям в `supabase/migrations/`.
**Итог:** все 9 правил держатся в базе. Три правила раньше держались только на странице или были не защищены — перенесены в базу миграцией `20261201000000_once_rules.sql`.

| № | Правило | Где обеспечено | Было до задания 23 |
|---|---|---|---|
| 1 | Ученик сдаёт задание **только один раз** | `unique (assignment_id, student_id)` в `submissions` — `20261130000000_assignments_by_link.sql:62`; в функции сдачи `on conflict do nothing` → «Это задание уже сдано» — `20261130100000_student_functions.sql:160` | В базе |
| 2 | Сдать может **только тот, кому задание выдано** | Составной внешний ключ `submissions → assignment_students` — `20261130000000_assignments_by_link.sql:63` | В базе |
| 3 | Ученику одно задание выдаётся **только один раз** | `primary key (assignment_id, student_id)` в `assignment_students` — `20261130000000_assignments_by_link.sql:45` | В базе |
| 4 | У задания **одна** ссылка, и коды ссылок не повторяются | `public_code … unique` — `20261130000000_assignments_by_link.sql:16` | В базе |
| 5 | Код ссылки задаётся **только один раз** и потом не меняется (ссылка уже ушла в WhatsApp) | Триггер `assignments_keep_public_code` — `20261201000000_once_rules.sql:28–42` | **Не защищено:** RLS разрешал преподавателю менять любое поле задания |
| 6 | **Один** номер телефона — **один** ученик у преподавателя | Уникальный индекс `students_owner_phone_once (owner_id, phone_digits)` — `20261201000000_once_rules.sql:22`; страница показывает «Этот номер уже записан у другого ученика» | **Не защищено:** был обычный индекс, а вход по ссылке брал первого попавшегося ученика (`limit 1`) |
| 7 | У вопроса с выбором **ровно один** правильный ответ, и он среди вариантов | Одно поле `correct_index` + `check (correct_index between 0 and …)` — `20261130000000_assignments_by_link.sql:35` | В базе |
| 8 | Номер вопроса в задании **не повторяется** | `unique (assignment_id, position)` — `20261130000000_assignments_by_link.sql:29` | В базе |
| 9 | «Проверено» — **одна** отметка с датой проверки; у непроверенной работы даты нет | `check ((status = 'checked') = (checked_at is not null))` — `20261201000000_once_rules.sql:51` | **Только на странице:** дату ставил и сбрасывал код `src/app/assignments/actions.ts` |

Дополнительно, не «один раз», но рядом: ответы и баллы ученика после сдачи преподаватель изменить не может — `grant update (status, teacher_comment, checked_at)` — `20261130000000_assignments_by_link.sql:128`.

## Как проверить (SQL Editor в Supabase)
```sql
-- 6: второй ученик с тем же номером → ошибка duplicate key
insert into students (owner_id, full_name, phone)
select owner_id, 'Тест дубль', phone from students where phone is not null limit 1;

-- 5: смена кода ссылки → «Код ссылки задания нельзя менять после создания»
update assignments set public_code = 'test' where id = (select id from assignments limit 1);

-- 9: «проверено» без даты → ошибка submissions_checked_once
update submissions set checked_at = null where status = 'checked';
```

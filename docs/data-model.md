# Модель данных — «Урок готов»

## 1. Предложениями
- **Преподаватель** входит в сервис через Google или почту. У каждого пользователя есть **роль**: обычный пользователь (преподаватель) или админ.
- **Админ** ведёт общую **библиотеку уроков**: добавляет, редактирует и удаляет уроки. Все остальные уроки только видят.
- **Урок** относится к курсу (IELTS или General English), имеет уровень, навык, длительность, описание и пометку «есть домашка».
- Преподаватель работает **периодами** (поток, сезон): например, «Поток ноябрь–январь». Вместо того чтобы заводить новую таблицу учеников на каждый поток, ученик просто ссылается на свой период.
- У преподавателя есть **ученики**. Каждый ученик принадлежит одному преподавателю и (по желанию) одному периоду.
- Преподаватель создаёт **задание**: название, срок «сдать до», при желании урок из библиотеки, ссылка на свой материал и поток. В задании есть **вопросы** двух видов: выбор ответа (проверяется сам) и письменный ответ (проверяет преподаватель).
- Задание **выдаётся** конкретным ученикам. Ученик открывает его по ссылке с кодом и своим номером телефона, без аккаунта.
- Ученик **сдаёт** задание один раз: сдача хранит ответы, автобаллы, статус (сдано → проверено) и комментарий преподавателя. Нет сдачи — значит «не начал».
- Каждый преподаватель видит только своих учеников, периоды и назначения. Админ видит всё.

## 2. Таблицы, поля и связи

| Таблица | Поля | Связи |
|---|---|---|
| `profiles` | id, email, full_name, **role** (user / admin), created_at | 1 к 1 с пользователем Supabase Auth |
| `periods` | id, owner_id, title, starts_on, ends_on | owner_id → profiles |
| `lessons` | id, title, course, level, skill, minutes, description, has_homework, created_by | created_by → profiles |
| `students` | id, owner_id, period_id, full_name, **phone**, **phone_digits** (номер одними цифрами, считается сам), **joined_on** («в потоке с»), contact, target, notes | owner_id → profiles; period_id → periods |
| `assignments` | id, owner_id, title, lesson_id?, material_url?, due_on, period_id?, public_code (код ссылки), created_at | owner_id → profiles; lesson_id → lessons; period_id → periods |
| `questions` | id, assignment_id, position, kind (`choice` / `text`), text, options (jsonb), correct_index | assignment_id → assignments |
| `assignment_students` | assignment_id, student_id | кому выдано: assignments ↔ students |
| `submissions` | id, assignment_id, student_id, answers (jsonb), auto_score, max_auto, status (`submitted` / `checked`), teacher_comment, submitted_at, checked_at | (assignment_id, student_id) → assignment_students; одна сдача на ученика |

```
profiles 1──* periods 1──* students
profiles 1──* assignments *──1 lessons
assignments 1──* questions
assignments *──* students   (через assignment_students)
assignment_students 1──0..1 submissions
```

## 3. Где это в коде
- Миграции: `supabase/migrations/20261113000000_init.sql`, `20261129000000_students_phone_joined.sql`, `20261130000000_assignments_by_link.sql`, `20261130100000_student_functions.sql`
- Права доступа: политики Row Level Security в миграциях + функции `is_admin()` и `owns_assignment()`
- Ученик без входа работает только через две функции базы: `student_open_assignment(код, телефон)` — задание и вопросы без правильных ответов, и `student_submit_assignment(код, телефон, ответы)` — сдача с подсчётом баллов в базе. Прямого доступа к таблицам заданий у `anon` нет.
- Сдачи создаёт только ученик через эти функции; преподаватель может поменять в сдаче лишь статус и комментарий

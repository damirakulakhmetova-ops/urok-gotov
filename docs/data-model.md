# Модель данных — «Урок готов»

## 1. Предложениями
- **Преподаватель** входит в сервис через Google или почту. У каждого пользователя есть **роль**: обычный пользователь (преподаватель) или админ.
- **Админ** ведёт общую **библиотеку уроков**: добавляет, редактирует и удаляет уроки. Все остальные уроки только видят.
- **Урок** относится к курсу (IELTS или General English), имеет уровень, навык, длительность, описание и пометку «есть домашка».
- Преподаватель работает **периодами** (поток, сезон): например, «Поток ноябрь–январь». Вместо того чтобы заводить новую таблицу учеников на каждый поток, ученик просто ссылается на свой период.
- У преподавателя есть **ученики**. Каждый ученик принадлежит одному преподавателю и (по желанию) одному периоду.
- Преподаватель **назначает** уроки ученикам: назначение связывает ученика и урок, имеет срок и статус (назначено → сделано → проверено).
- Каждый преподаватель видит только своих учеников, периоды и назначения. Админ видит всё.

## 2. Таблицы, поля и связи

| Таблица | Поля | Связи |
|---|---|---|
| `profiles` | id, email, full_name, **role** (user / admin), created_at | 1 к 1 с пользователем Supabase Auth |
| `periods` | id, owner_id, title, starts_on, ends_on | owner_id → profiles |
| `lessons` | id, title, course, level, skill, minutes, description, has_homework, created_by | created_by → profiles |
| `students` | id, owner_id, period_id, full_name, contact, target, notes | owner_id → profiles; period_id → periods |
| `assignments` | id, owner_id, student_id, lesson_id, due_on, status | student_id → students; lesson_id → lessons |

```
profiles 1──* periods 1──* students 1──* assignments *──1 lessons
profiles 1──* students
```

## 3. Где это в коде
- Миграция: `supabase/migrations/20261113000000_init.sql`
- Права доступа: политики Row Level Security в той же миграции + функция `is_admin()`

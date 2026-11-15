-- «Урок готов» — первая миграция: модель данных, роли и правила доступа (RLS)

-- ============ 1. Профили и роли ============
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- Профиль создаётся автоматически при первом входе (Google или почта)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Проверка роли на сервере (в базе), а не только в интерфейсе
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ============ 2. Периоды (потоки / сезоны) ============
create table public.periods (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null,
  starts_on date,
  ends_on date,
  created_at timestamptz not null default now()
);

-- ============ 3. Библиотека уроков (ведёт админ) ============
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  course text not null check (course in ('IELTS', 'General English')),
  level text not null,
  skill text not null check (skill in ('Reading', 'Listening', 'Writing', 'Speaking', 'Grammar')),
  minutes int not null default 60 check (minutes > 0),
  description text,
  has_homework boolean not null default true,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============ 4. Ученики преподавателя ============
create table public.students (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  period_id uuid references public.periods (id) on delete set null,
  full_name text not null,
  contact text,
  target text,
  notes text,
  created_at timestamptz not null default now()
);

-- ============ 5. Назначения: урок → ученик ============
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  due_on date,
  status text not null default 'assigned' check (status in ('assigned', 'done', 'checked')),
  created_at timestamptz not null default now()
);

create index on public.students (owner_id, period_id);
create index on public.periods (owner_id);
create index on public.assignments (owner_id, student_id);

-- ============ 6. Правила доступа (Row Level Security) ============
alter table public.profiles enable row level security;
alter table public.periods enable row level security;
alter table public.lessons enable row level security;
alter table public.students enable row level security;
alter table public.assignments enable row level security;

-- Профиль: видишь свой, админ видит все. Роль меняет только админ.
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles: admin updates" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Уроки: каталог виден всем, менять может только админ
create policy "lessons: read all" on public.lessons
  for select to anon, authenticated using (true);
create policy "lessons: admin insert" on public.lessons
  for insert to authenticated with check (public.is_admin());
create policy "lessons: admin update" on public.lessons
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "lessons: admin delete" on public.lessons
  for delete to authenticated using (public.is_admin());

-- Периоды, ученики, назначения: каждый преподаватель видит и меняет только своё; админ — читает всё
create policy "periods: own" on public.periods
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "periods: admin read" on public.periods
  for select to authenticated using (public.is_admin());

create policy "students: own" on public.students
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "students: admin read" on public.students
  for select to authenticated using (public.is_admin());

create policy "assignments: own" on public.assignments
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "assignments: admin read" on public.assignments
  for select to authenticated using (public.is_admin());

-- ============ 7. Стартовые уроки ============
insert into public.lessons (title, course, level, skill, minutes, description, has_homework) values
 ('Matching Headings: стратегия за 20 минут', 'IELTS', 'Band 5.5–6.5', 'Reading', 60, 'Пошаговая стратегия, 2 текста формата экзамена и разбор типичных ловушек.', true),
 ('Task 1: описание графиков и диаграмм', 'IELTS', 'Band 6–7', 'Writing', 90, 'Структура ответа, лексика трендов, образец на 7.0 и чек-лист проверки.', true),
 ('Speaking Part 2: как говорить 2 минуты', 'IELTS', 'Band 5.5–6.5', 'Speaking', 60, 'Техника планирования за минуту, 12 карточек и критерии оценки.', true),
 ('Section 3: академические диалоги', 'IELTS', 'Band 6–7', 'Listening', 60, 'Аудио формата экзамена, работа с синонимами и дистракторами.', false),
 ('Task 2: opinion essay от плана до текста', 'IELTS', 'Band 6.5–7.5', 'Writing', 90, 'Как развернуть аргумент, связки, разбор эссе ученика с комментариями.', true),
 ('Present Perfect vs Past Simple', 'General English', 'B1', 'Grammar', 60, 'Объяснение на таймлайнах, 30 упражнений и игра для онлайн-урока.', true),
 ('Small talk: знакомство и работа', 'General English', 'A2', 'Speaking', 45, 'Ролевые карточки, фразы-шаблоны и видео для разогрева.', false),
 ('News reading: тексты из СМИ', 'General English', 'B2', 'Reading', 60, 'Адаптированная статья, вопросы на понимание и лексика по теме.', true),
 ('Conditionals 0–3 в одном уроке', 'General English', 'B1–B2', 'Grammar', 75, 'Схема, примеры из сериалов и тест с автопроверкой.', true);

-- Шаг 2 плана: задания по ссылке — задания, вопросы, кому выдано, сдачи (спека, раздел 4)
-- Старая таблица assignments (урок → один ученик, статус руками) была пустой и нигде не использовалась.

drop table if exists public.assignments;

-- ============ 1. Задание ============
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  lesson_id uuid references public.lessons (id) on delete set null,
  material_url text,
  due_on date not null default (current_date + 3),
  period_id uuid references public.periods (id) on delete set null,
  -- Код в ссылке /t/<code>: 12 случайных символов. Сам по себе не пускает — нужен ещё номер ученика.
  public_code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  created_at timestamptz not null default now()
);

-- ============ 2. Вопросы ============
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  position int not null,
  kind text not null check (kind in ('choice', 'text')),
  text text not null check (length(trim(text)) > 0),
  options jsonb,
  correct_index int,
  unique (assignment_id, position),
  -- Выбор ответа: минимум 2 варианта и правильный среди них. Письменный: без вариантов и без правильного.
  check (
    (kind = 'choice'
      and jsonb_typeof(options) = 'array'
      and jsonb_array_length(options) >= 2
      and correct_index between 0 and jsonb_array_length(options) - 1)
    or
    (kind = 'text' and options is null and correct_index is null)
  )
);

-- ============ 3. Кому выдано ============
create table public.assignment_students (
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  primary key (assignment_id, student_id)
);

-- ============ 4. Сдачи ============
-- «Не начал» не хранится: это отсутствие строки здесь.
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null,
  student_id uuid not null,
  answers jsonb not null default '[]'::jsonb,
  auto_score int not null default 0,
  max_auto int not null default 0,
  status text not null default 'submitted' check (status in ('submitted', 'checked')),
  teacher_comment text,
  submitted_at timestamptz not null default now(),
  checked_at timestamptz,
  -- Одна сдача на ученика, и только от того, кому задание выдано
  unique (assignment_id, student_id),
  foreign key (assignment_id, student_id)
    references public.assignment_students (assignment_id, student_id) on delete cascade
);

create index on public.assignments (owner_id, created_at desc);
create index on public.questions (assignment_id, position);
create index on public.assignment_students (student_id);
create index on public.submissions (student_id);

-- ============ 5. Права (RLS) ============
-- Видит и меняет только владелец задания; админ — читает всё (правило урока 3).
-- Для anon политик нет: ученик попадёт сюда только через функции базы (шаг 9 плана).
alter table public.assignments enable row level security;
alter table public.questions enable row level security;
alter table public.assignment_students enable row level security;
alter table public.submissions enable row level security;

create or replace function public.owns_assignment(a uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.assignments where id = a and owner_id = auth.uid());
$$;

-- Задание: своё. Поток и урок — только свой поток (урок из общей библиотеки любой).
create policy "assignments: own" on public.assignments
  for all to authenticated
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and (period_id is null or exists (select 1 from public.periods p where p.id = period_id and p.owner_id = auth.uid()))
  );
create policy "assignments: admin read" on public.assignments
  for select to authenticated using (public.is_admin());

-- Вопросы: только в своих заданиях
create policy "questions: own" on public.questions
  for all to authenticated
  using (public.owns_assignment(assignment_id))
  with check (public.owns_assignment(assignment_id));
create policy "questions: admin read" on public.questions
  for select to authenticated using (public.is_admin());

-- Кому выдано: своё задание и только свои ученики
create policy "assignment_students: own" on public.assignment_students
  for all to authenticated
  using (public.owns_assignment(assignment_id))
  with check (
    public.owns_assignment(assignment_id)
    and exists (select 1 from public.students s where s.id = student_id and s.owner_id = auth.uid())
  );
create policy "assignment_students: admin read" on public.assignment_students
  for select to authenticated using (public.is_admin());

-- Сдачи: преподаватель читает и проверяет (комментарий, статус), но не создаёт —
-- сдачу создаёт только ученик через функцию базы.
create policy "submissions: owner read" on public.submissions
  for select to authenticated using (public.owns_assignment(assignment_id));
create policy "submissions: owner check" on public.submissions
  for update to authenticated
  using (public.owns_assignment(assignment_id))
  with check (public.owns_assignment(assignment_id));
create policy "submissions: admin read" on public.submissions
  for select to authenticated using (public.is_admin());

-- Ответы и баллы ученика преподаватель поменять не может — только комментарий и статус
revoke update on public.submissions from authenticated;
grant update (status, teacher_comment, checked_at) on public.submissions to authenticated;

-- anon сюда не ходит совсем, даже если кто-то по ошибке добавит политику
revoke all on public.assignments, public.questions, public.assignment_students, public.submissions from anon;

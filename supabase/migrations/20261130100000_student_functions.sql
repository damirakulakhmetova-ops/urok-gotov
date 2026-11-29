-- Шаг 9 плана: ученик без аккаунта открывает и сдаёт задание по коду ссылки и своему номеру телефона.
-- Прямого доступа к таблицам у anon нет (шаг 2). Есть только две функции ниже: они сами проверяют
-- код и номер и отдают ровно то, что нужно ученику — без правильных ответов и без чужих данных.

-- ============ 1. Номер одними цифрами — то же правило, что у students.phone_digits ============
create or replace function public.normalize_phone(p text)
returns text language sql immutable set search_path = '' as $$
  select case
    when regexp_replace(coalesce(p, ''), '\D', '', 'g') ~ '^8\d{10}$'
      then '7' || substr(regexp_replace(p, '\D', '', 'g'), 2)
    else nullif(regexp_replace(coalesce(p, ''), '\D', '', 'g'), '')
  end;
$$;

-- ============ 2. Найти задание и ученика по коду и номеру ============
-- Внутренняя: возвращает id задания и id ученика либо код ошибки. Снаружи не вызывается.
create or replace function public.student_lookup(p_code text, p_phone text,
  out assignment_id uuid, out student_id uuid, out err text)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_owner uuid;
  v_digits text := public.normalize_phone(p_phone);
begin
  select a.id, a.owner_id into assignment_id, v_owner
  from public.assignments a where a.public_code = trim(coalesce(p_code, ''));
  if assignment_id is null then
    err := 'not_found';
    return;
  end if;

  if v_digits is null or length(v_digits) < 10 then
    err := 'phone';
    return;
  end if;

  -- Ученик этого преподавателя с таким номером, которому выдано именно это задание
  select s.id into student_id
  from public.assignment_students x
  join public.students s on s.id = x.student_id
  where x.assignment_id = student_lookup.assignment_id
    and s.owner_id = v_owner
    and s.phone_digits = v_digits
  limit 1;
  if student_id is null then
    err := 'phone';
  end if;
end;
$$;

-- ============ 3. Открыть задание ============
-- Ответ: { error } или { assignment, student, questions, submission }.
-- В вопросах НЕТ correct_index. Комментарий преподавателя виден только после проверки.
create or replace function public.student_open_assignment(p_code text, p_phone text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  l record;
begin
  select * into l from public.student_lookup(p_code, p_phone);
  if l.err is not null then
    return jsonb_build_object('error', l.err);
  end if;

  return jsonb_build_object(
    'assignment', (
      select jsonb_build_object(
        'title', a.title,
        'due_on', a.due_on,
        'material_url', a.material_url,
        'lesson_title', (select le.title from public.lessons le where le.id = a.lesson_id)
      )
      from public.assignments a where a.id = l.assignment_id
    ),
    'student', (select jsonb_build_object('full_name', s.full_name) from public.students s where s.id = l.student_id),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'position', q.position, 'kind', q.kind, 'text', q.text, 'options', q.options
      ) order by q.position)
      from public.questions q where q.assignment_id = l.assignment_id
    ), '[]'::jsonb),
    'submission', (
      select jsonb_build_object(
        'answers', sb.answers,
        'auto_score', sb.auto_score,
        'max_auto', sb.max_auto,
        'status', sb.status,
        'submitted_at', sb.submitted_at,
        'teacher_comment', case when sb.status = 'checked' then sb.teacher_comment end
      )
      from public.submissions sb
      where sb.assignment_id = l.assignment_id and sb.student_id = l.student_id
    )
  );
end;
$$;

-- ============ 4. Сдать задание ============
-- p_answers: { "<id вопроса>": номер варианта (для выбора) или текст (для письменного) }.
-- Баллы считаются здесь, в базе: правильные ответы в браузер не попадают.
-- Ответ: { error } или { ok: true, auto_score, max_auto }.
create or replace function public.student_submit_assignment(p_code text, p_phone text, p_answers jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  l record;
  q record;
  v_given jsonb;
  v_answers jsonb := '[]'::jsonb;
  v_score int := 0;
  v_max int := 0;
  v_choice int;
  v_text text;
  v_inserted int;
begin
  select * into l from public.student_lookup(p_code, p_phone);
  if l.err is not null then
    return jsonb_build_object('error', l.err);
  end if;

  if jsonb_typeof(p_answers) is distinct from 'object' then
    return jsonb_build_object('error', 'bad_answers');
  end if;

  if exists (select 1 from public.submissions sb where sb.assignment_id = l.assignment_id and sb.student_id = l.student_id) then
    return jsonb_build_object('error', 'already_submitted');
  end if;

  for q in
    select * from public.questions where assignment_id = l.assignment_id order by position
  loop
    v_given := p_answers -> q.id::text;

    if q.kind = 'choice' then
      v_max := v_max + 1;
      -- Номер варианта: целое число в пределах списка; иначе вопрос не отвечен
      if jsonb_typeof(v_given) = 'number'
         and (v_given #>> '{}') ~ '^\d+$'
         and (v_given #>> '{}')::int < jsonb_array_length(q.options) then
        v_choice := (v_given #>> '{}')::int;
      else
        return jsonb_build_object('error', 'unanswered');
      end if;
      if v_choice = q.correct_index then
        v_score := v_score + 1;
      end if;
      v_answers := v_answers || jsonb_build_array(jsonb_build_object(
        'question_id', q.id, 'position', q.position, 'kind', 'choice',
        'choice', v_choice, 'correct', v_choice = q.correct_index
      ));
    else
      -- Письменный ответ необязателен; храним не больше 5000 символов
      v_text := case when jsonb_typeof(v_given) = 'string' then left(trim(v_given #>> '{}'), 5000) else '' end;
      v_answers := v_answers || jsonb_build_array(jsonb_build_object(
        'question_id', q.id, 'position', q.position, 'kind', 'text', 'text', v_text
      ));
    end if;
  end loop;

  -- Одна сдача на ученика: если две вкладки нажали «Сдать» одновременно, вторая не пройдёт
  insert into public.submissions (assignment_id, student_id, answers, auto_score, max_auto)
  values (l.assignment_id, l.student_id, v_answers, v_score, v_max)
  on conflict (assignment_id, student_id) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    return jsonb_build_object('error', 'already_submitted');
  end if;

  return jsonb_build_object('ok', true, 'auto_score', v_score, 'max_auto', v_max);
end;
$$;

-- ============ 5. Кто что может вызывать ============
-- По умолчанию функции может вызвать кто угодно (PUBLIC) — сначала забираем у всех.
revoke execute on function public.normalize_phone(text) from public, anon, authenticated;
revoke execute on function public.student_lookup(text, text) from public, anon, authenticated;
revoke execute on function public.student_open_assignment(text, text) from public, anon, authenticated;
revoke execute on function public.student_submit_assignment(text, text, jsonb) from public, anon, authenticated;

-- Ученику (anon) — только две функции. Преподаватель (authenticated) тоже может открыть ссылку в своём браузере.
grant execute on function public.student_open_assignment(text, text) to anon, authenticated;
grant execute on function public.student_submit_assignment(text, text, jsonb) to anon, authenticated;

-- Служебные функции прошлых миграций без входа не нужны (предупреждение Security Advisor после шага 2).
-- is_admin и owns_assignment нужны вошедшим — их используют правила RLS.
revoke execute on function public.owns_assignment(uuid) from public, anon;
revoke execute on function public.is_admin() from public, anon;
-- handle_new_user вызывается только триггером при регистрации, не через API
revoke execute on function public.handle_new_user() from public, anon, authenticated;

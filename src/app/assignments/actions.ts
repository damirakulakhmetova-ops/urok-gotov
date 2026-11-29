"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import {
  todayAlmaty,
  validateAssignment,
  type AssignmentErrors,
  type AssignmentInput,
  type QuestionInput,
} from "@/lib/assignment-input";

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const strOrNull = (v: unknown) => str(v) || null;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Браузеру на слово не верим: приводим всё, что пришло, к ожидаемому виду
function normalize(raw: unknown): AssignmentInput {
  const r = (raw ?? {}) as Record<string, unknown>;
  const questions: QuestionInput[] = Array.isArray(r.questions)
    ? r.questions.map((q): QuestionInput => {
        const x = (q ?? {}) as Record<string, unknown>;
        if (x.kind === "choice") {
          return {
            kind: "choice",
            text: str(x.text),
            options: Array.isArray(x.options) ? x.options.map(str) : [],
            correct: Number.isInteger(x.correct) ? (x.correct as number) : null,
          };
        }
        return { kind: "text", text: str(x.text) };
      })
    : [];
  const ids = Array.isArray(r.student_ids) ? r.student_ids.filter((id): id is string => typeof id === "string" && UUID.test(id)) : [];
  return {
    title: str(r.title).slice(0, 200),
    lesson_id: UUID.test(str(r.lesson_id)) ? str(r.lesson_id) : null,
    material_url: strOrNull(r.material_url),
    due_on: str(r.due_on),
    period_id: UUID.test(str(r.period_id)) ? str(r.period_id) : null,
    student_ids: [...new Set(ids)],
    questions,
  };
}

export async function createAssignment(raw: unknown): Promise<{ errors: AssignmentErrors }> {
  // Только вошедший преподаватель (правило урока 3); дальше всё под его RLS
  const { supabase } = await requireUser();
  const input = normalize(raw);

  const errors = validateAssignment(input, todayAlmaty());
  if (Object.keys(errors).length) return { errors };

  // Все выбранные ученики — свои? RLS вернёт только своих, так что сравниваем количество
  const { data: own } = await supabase.from("students").select("id").in("id", input.student_ids);
  if ((own?.length ?? 0) !== input.student_ids.length) {
    return { errors: { students: "Список учеников изменился — обновите страницу и выберите заново" } };
  }

  const { data: assignment, error: aErr } = await supabase
    .from("assignments")
    .insert({
      title: input.title,
      lesson_id: input.lesson_id,
      material_url: input.material_url,
      due_on: input.due_on,
      period_id: input.period_id,
    })
    .select("id")
    .single();
  if (aErr || !assignment) {
    return { errors: { form: "Не удалось сохранить задание. Попробуйте ещё раз." } };
  }

  // Три таблицы пишутся по очереди; если вторая или третья запись не прошла —
  // удаляем задание целиком (вопросы и «кому» удалятся каскадом), чтобы не осталось половины
  const { error: qErr } = await supabase.from("questions").insert(
    input.questions.map((q, i) => ({
      assignment_id: assignment.id,
      position: i + 1,
      kind: q.kind,
      text: q.text,
      options: q.kind === "choice" ? q.options : null,
      correct_index: q.kind === "choice" ? q.correct : null,
    }))
  );
  const { error: sErr } = qErr
    ? { error: qErr }
    : await supabase
        .from("assignment_students")
        .insert(input.student_ids.map((student_id) => ({ assignment_id: assignment.id, student_id })));

  if (qErr || sErr) {
    await supabase.from("assignments").delete().eq("id", assignment.id);
    return { errors: { form: "Не удалось сохранить задание. Попробуйте ещё раз." } };
  }

  revalidatePath("/assignments");
  redirect(`/assignments/${assignment.id}/send`);
}

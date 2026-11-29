"use server";

import { createClient } from "@/lib/supabase/server";
import { studentErrorText, type StudentAssignment, type StudentErrorCode } from "@/lib/student-assignment";

// Ученик без аккаунта: всё решает функция базы — она сама проверяет код ссылки и номер (шаг 9).
// Здесь только передаём их и превращаем код ошибки в понятный текст.
export async function openAssignment(
  code: string,
  phone: string
): Promise<{ ok: true; data: StudentAssignment } | { ok: false; error: string; code?: StudentErrorCode }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("student_open_assignment", {
    p_code: String(code).slice(0, 64),
    p_phone: String(phone).slice(0, 32),
  });
  if (error || !data) return { ok: false, error: studentErrorText.network };
  if (data.error) {
    const c = data.error as StudentErrorCode;
    return { ok: false, error: studentErrorText[c] ?? studentErrorText.network, code: c };
  }
  return { ok: true, data: data as StudentAssignment };
}

// Сдать: баллы считает база (правильных ответов здесь нет). После сдачи заново открываем задание,
// чтобы показать итог ровно так, как он сохранён.
export async function submitAssignment(
  code: string,
  phone: string,
  answers: Record<string, number | string>
): Promise<{ ok: true; data: StudentAssignment } | { ok: false; error: string; code?: StudentErrorCode }> {
  // Только «id вопроса → номер варианта или текст», остальное отбрасываем
  const clean: Record<string, number | string> = {};
  for (const [id, v] of Object.entries(answers ?? {})) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) continue;
    if (typeof v === "number" && Number.isInteger(v) && v >= 0) clean[id] = v;
    else if (typeof v === "string") clean[id] = v.slice(0, 5000);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("student_submit_assignment", {
    p_code: String(code).slice(0, 64),
    p_phone: String(phone).slice(0, 32),
    p_answers: clean,
  });
  if (error || !data) return { ok: false, error: studentErrorText.network };
  // «Уже сдано» — не ошибка для ученика: просто покажем его итог
  if (data.error && data.error !== "already_submitted") {
    const c = data.error as StudentErrorCode;
    return { ok: false, error: studentErrorText[c] ?? studentErrorText.network, code: c };
  }
  return openAssignment(code, phone);
}

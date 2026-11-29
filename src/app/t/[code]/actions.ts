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

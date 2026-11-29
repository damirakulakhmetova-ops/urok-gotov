"use server";

import { requireUser } from "@/lib/auth";
import { draftQuestions, MAX_DESCRIPTION, type AiResult } from "@/lib/ai-questions";

// «Собрать черновик вопросов». Только для вошедшего преподавателя — каждый вызов стоит денег.
export async function generateQuestionDraft(description: unknown): Promise<AiResult> {
  await requireUser();
  const text = typeof description === "string" ? description.trim() : "";
  if (text.length < 10) return { ok: false, error: "Опишите задание подробнее — хотя бы одним предложением." };
  if (text.length > MAX_DESCRIPTION) return { ok: false, error: `Описание длиннее ${MAX_DESCRIPTION} символов — сократите его.` };
  return draftQuestions(text);
}

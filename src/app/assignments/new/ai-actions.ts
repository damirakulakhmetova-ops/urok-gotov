"use server";

import { requireUser } from "@/lib/auth";
import { draftQuestions, isValidImage, MAX_DESCRIPTION, type AiResult } from "@/lib/ai-questions";

const DEFAULT_FOR_IMAGE = "Составь задание по этой странице учебника.";

// «Собрать черновик вопросов». Только для вошедшего преподавателя — каждый вызов стоит денег.
// Скриншот (если есть) передаётся дальше в DeepSeek и нигде не сохраняется (спека, раздел 9).
export async function generateQuestionDraft(description: unknown, image?: unknown): Promise<AiResult> {
  await requireUser();
  const text = typeof description === "string" ? description.trim() : "";
  const img = typeof image === "string" && image ? image : undefined;

  if (img && !isValidImage(img)) {
    return { ok: false, error: "Не получилось прочитать картинку. Попробуйте другой файл: JPEG, PNG или WebP." };
  }
  if (!img && text.length < 10) return { ok: false, error: "Опишите задание подробнее — хотя бы одним предложением." };
  if (text.length > MAX_DESCRIPTION) return { ok: false, error: `Описание длиннее ${MAX_DESCRIPTION} символов — сократите его.` };

  return draftQuestions(text || DEFAULT_FOR_IMAGE, img);
}

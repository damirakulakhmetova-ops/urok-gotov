// Черновик вопросов от ИИ (DeepSeek). Только сервер: модуль читает DEEPSEEK_API_KEY
// и импортируется лишь из серверного действия — в браузер он не попадает (правило урока 0).
// DeepSeek совместим с OpenAI, поэтому используем пакет openai с адресом DeepSeek.

import OpenAI from "openai";
import { MAX_OPTIONS, questionError, type QuestionInput } from "@/lib/assignment-input";

const MODEL = "deepseek-flash"; // понимает и картинки — пригодится на шаге 19
export const MIN_AI_QUESTIONS = 3;
export const MAX_AI_QUESTIONS = 10;
export const MAX_DESCRIPTION = 2000;
// Скриншот приходит уже уменьшенным браузером; лимит серверного действия — 1 МБ (Next.js по умолчанию)
export const MAX_IMAGE_DATA_URL = 900_000;
const IMAGE_DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

export function isValidImage(dataUrl: string) {
  return dataUrl.length <= MAX_IMAGE_DATA_URL && IMAGE_DATA_URL.test(dataUrl);
}

// DeepSeek требует слово «json» в запросе и пример ответа (их документация, JSON Output)
const SYSTEM_PROMPT = `You help a private English and IELTS teacher in Kazakhstan prepare homework.
The teacher describes the homework (in Russian or English). Write between ${MIN_AI_QUESTIONS} and ${MAX_AI_QUESTIONS} questions for the student.

Question kinds:
- "choice": one correct answer among 2-${MAX_OPTIONS} options. "correct" is the 0-based index of the right option. Wrong options must be plausible but clearly wrong for a student at that level.
- "text": a short written answer that the teacher checks by hand.

Rules:
- Follow the teacher's request for the number and kinds of questions. If they don't say, write 5 questions, mostly "choice", plus one "text" if a written task fits.
- Write the questions themselves in English unless the teacher asks otherwise.
- Use gaps as ___ (three underscores).
- If a textbook page image is attached, base the questions on its exercises, words and grammar; do not copy whole texts.
- Never invent student names or personal data.

Answer with json only, exactly in this format:
{"questions":[{"kind":"choice","text":"She ___ in Almaty since 2020.","options":["has lived","lived","lives"],"correct":0},{"kind":"text","text":"Write 3 sentences about what you have done today."}]}`;

export type AiResult = { ok: true; questions: QuestionInput[]; dropped: number } | { ok: false; error: string };

// Текст из спеки (раздел 6) — одинаковый для любой ошибки ИИ; подробности только в логе сервера
const AI_FAILED = "Не получилось собрать вопросы. Попробуйте ещё раз или создайте вручную.";

function client() {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return null;
  // 60 секунд и одна автоповторная попытка при сетевом сбое, 429 или 5xx
  return new OpenAI({ apiKey, baseURL: "https://api.deepseek.com", timeout: 60_000, maxRetries: 1 });
}

// ИИ почти всегда ставит правильный вариант первым — ученики это быстро заметят.
// Перемешиваем варианты и пересчитываем номер правильного.
function shuffleChoice(q: Extract<QuestionInput, { kind: "choice" }>): QuestionInput {
  if (q.correct === null || q.correct < 0 || q.correct >= q.options.length) return q;
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...q, options: order.map((i) => q.options[i]), correct: order.indexOf(q.correct) };
}

// Ответ ИИ не доверяем: приводим к нашему виду и пропускаем через те же правила, что ручные вопросы
function toQuestions(raw: unknown): { questions: QuestionInput[]; dropped: number } {
  const list = (raw as { questions?: unknown })?.questions;
  if (!Array.isArray(list)) return { questions: [], dropped: 0 };
  const parsed = list.slice(0, MAX_AI_QUESTIONS).map((x): QuestionInput => {
    const q = (x ?? {}) as Record<string, unknown>;
    const text = typeof q.text === "string" ? q.text.trim().slice(0, 1000) : "";
    if (q.kind === "choice") {
      const options = Array.isArray(q.options)
        ? q.options.filter((o): o is string => typeof o === "string").map((o) => o.trim().slice(0, 300))
        : [];
      return { kind: "choice", text, options, correct: Number.isInteger(q.correct) ? (q.correct as number) : null };
    }
    return { kind: "text", text };
  });
  const questions = parsed
    .filter((q) => !questionError(q))
    .map((q) => (q.kind === "choice" ? shuffleChoice(q) : q));
  return { questions, dropped: list.length - questions.length };
}

// image — data:-адрес скриншота страницы учебника. Отправляется в DeepSeek один раз и нигде не сохраняется.
export async function draftQuestions(description: string, image?: string): Promise<AiResult> {
  const ai = client();
  if (!ai) {
    console.error("[ai] DEEPSEEK_API_KEY не задан");
    return { ok: false, error: "ИИ не настроен. Создайте вопросы вручную." };
  }

  // DeepSeek иногда возвращает пустой ответ вместо JSON (их документация) — тогда пробуем ещё раз
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await ai.chat.completions.create({
        model: MODEL,
        max_tokens: 4000,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          image
            ? {
                role: "user",
                content: [
                  { type: "text", text: description },
                  { type: "image_url", image_url: { url: image } },
                ],
              }
            : { role: "user", content: description },
        ],
      });
      const choice = res.choices[0];
      const content = choice?.message?.content?.trim();
      if (!content) {
        console.warn(`[ai] пустой ответ, попытка ${attempt}, finish_reason=${choice?.finish_reason}`);
        continue;
      }
      let json: unknown;
      try {
        json = JSON.parse(content);
      } catch {
        console.warn(`[ai] не JSON, попытка ${attempt}, finish_reason=${choice?.finish_reason}`);
        continue;
      }
      const { questions, dropped } = toQuestions(json);
      if (questions.length === 0) {
        console.warn(`[ai] ни одного годного вопроса, попытка ${attempt}`);
        continue;
      }
      return { ok: true, questions, dropped };
    } catch (err) {
      // Типы ошибок SDK, от частных к общим; ключ в лог не пишем
      if (err instanceof OpenAI.AuthenticationError) {
        console.error("[ai] DeepSeek отклонил ключ (401) — проверьте DEEPSEEK_API_KEY");
      } else if (err instanceof OpenAI.RateLimitError) {
        console.error("[ai] DeepSeek: слишком много запросов (429)");
      } else if (err instanceof OpenAI.APIError && err.status === 402) {
        console.error("[ai] DeepSeek: на счёте закончились деньги (402)");
        return { ok: false, error: "ИИ временно недоступен. Создайте вопросы вручную." };
      } else if (err instanceof OpenAI.APIError) {
        console.error(`[ai] DeepSeek API error ${err.status}: ${err.message}`);
      } else {
        console.error("[ai] сбой запроса к DeepSeek:", err instanceof Error ? err.message : err);
      }
      return { ok: false, error: AI_FAILED };
    }
  }
  return { ok: false, error: AI_FAILED };
}

// Что форма «Новое задание» отправляет на сервер, и общие правила проверки.
// Одни и те же правила работают в браузере (подсказки сразу) и на сервере (защита) —
// и совпадают с ограничениями в базе (миграция 20261130000000_assignments_by_link.sql).

export type QuestionInput =
  | { kind: "choice"; text: string; options: string[]; correct: number | null }
  | { kind: "text"; text: string };

export type AssignmentInput = {
  title: string;
  lesson_id: string | null;
  material_url: string | null;
  due_on: string; // YYYY-MM-DD
  period_id: string | null;
  student_ids: string[];
  questions: QuestionInput[];
};

export type AssignmentErrors = Partial<
  Record<"title" | "material_url" | "due_on" | "students" | "questions" | "form", string>
>;

export const MAX_OPTIONS = 6;
export const MAX_QUESTIONS = 30;

// «Сегодня» по времени Казахстана, а не сервера (Vercel живёт в UTC)
export function todayAlmaty(offsetDays = 0) {
  return new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000).toLocaleDateString("sv-SE", {
    timeZone: "Asia/Almaty",
  });
}

export function questionError(q: QuestionInput): string | undefined {
  if (!q.text.trim()) return "Напишите текст вопроса";
  if (q.kind === "choice") {
    if (q.options.length < 2) return "Нужно минимум 2 варианта ответа";
    if (q.options.length > MAX_OPTIONS) return `Не больше ${MAX_OPTIONS} вариантов`;
    if (q.options.some((o) => !o.trim())) return "Заполните все варианты или удалите пустые";
    if (q.correct === null || q.correct < 0 || q.correct >= q.options.length) return "Не отмечен правильный вариант";
  }
  return undefined;
}

export function validateAssignment(input: AssignmentInput, today: string): AssignmentErrors {
  const e: AssignmentErrors = {};
  if (!input.title.trim()) e.title = "Укажите название задания";
  if (input.material_url && !/^https?:\/\/\S+$/i.test(input.material_url))
    e.material_url = "Ссылка должна начинаться с http:// или https://";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.due_on)) e.due_on = "Укажите срок";
  else if (input.due_on < today) e.due_on = "Срок не может быть в прошлом";
  if (input.student_ids.length === 0) e.students = "Выберите поток или хотя бы одного ученика";
  if (input.questions.length === 0) e.questions = "Добавьте хотя бы один вопрос";
  else if (input.questions.length > MAX_QUESTIONS) e.questions = `Не больше ${MAX_QUESTIONS} вопросов`;
  else if (input.questions.some((q) => questionError(q))) e.questions = "Исправьте вопросы, отмеченные красным";
  return e;
}

import { CircleAlert } from "lucide-react";

// Ошибка сохранения из ?error=… — видна на экране, а не только в консоли (правило урока 6)
const MESSAGES: Record<string, string> = {
  phone: "Этот номер уже записан у другого ученика. Один номер — один ученик: иначе по ссылке задание сдаст не тот человек.",
  save: "Не удалось сохранить. Изменения не записаны — проверьте интернет и попробуйте ещё раз.",
  delete: "Не удалось удалить. Обновите страницу и попробуйте ещё раз.",
  name: "Не сохранено: впишите имя ученика.",
  period_title: "Не сохранено: впишите название потока.",
};

export function SaveError({ code }: { code: unknown }) {
  const message = typeof code === "string" ? MESSAGES[code] : undefined;
  if (!message) return null;
  return (
    <p
      role="alert"
      className="mb-4 flex items-start gap-1.5 rounded-[var(--radius)] border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" /> {message}
    </p>
  );
}

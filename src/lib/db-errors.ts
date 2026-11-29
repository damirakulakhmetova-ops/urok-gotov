import { notFound } from "next/navigation";

// Ошибка запроса к базе на серверной странице:
// - мусор вместо id в адресе (/assignments/abc) — для человека это «не найдено» (код Postgres 22P02);
// - всё остальное — сбой: бросаем, и его покажет error.tsx с кнопкой «Повторить».
// Нет ошибки — ничего не делаем; пустой результат страница обрабатывает сама (обычно notFound()).
export function failOnDbError(error: { code?: string; message: string } | null, what: string) {
  if (!error) return;
  if (error.code === "22P02") notFound();
  throw new Error(`Не удалось загрузить ${what}: ${error.message}`);
}

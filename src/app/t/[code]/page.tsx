import type { Metadata } from "next";
import { Link2Off } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { studentErrorText } from "@/lib/student-assignment";
import { Card, CardContent } from "@/components/ui/card";
import { StudentEntry } from "./student-entry";

export const metadata: Metadata = {
  title: "Домашнее задание — Урок готов",
  // Личная ссылка ученика: поисковикам её не показываем
  robots: { index: false, follow: false },
};

export default async function StudentAssignmentPage({ params }: PageProps<"/t/[code]">) {
  const { code } = await params;

  // Есть ли такое задание — спрашиваем функцию базы без номера: она ответит «not_found» или «phone».
  // Название и вопросы она без верного номера не отдаст.
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("student_open_assignment", { p_code: code.slice(0, 64), p_phone: "" });
  // Сбой связи с базой — не «задание не найдено», а ошибка с «Повторить» (error.tsx)
  if (error) throw new Error(`Не удалось открыть задание: ${error.message}`);
  const exists = data?.error !== "not_found";

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-10">
      {exists ? (
        <StudentEntry code={code} />
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Link2Off className="size-10 text-muted-foreground" />
            <p className="text-lg font-medium">Задание не найдено</p>
            <p className="max-w-sm text-sm text-muted-foreground">{studentErrorText.not_found}</p>
          </CardContent>
        </Card>
      )}
    </main>
  );
}

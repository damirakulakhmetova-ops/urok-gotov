import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function SendAssignmentPage({ params }: PageProps<"/assignments/[id]/send">) {
  const { id } = await params;
  const { supabase } = await requireUser();

  // RLS: чужое задание вернётся пустым — показываем «не найдено»
  const { data: a } = await supabase
    .from("assignments")
    .select("id, title, due_on, questions(count), assignment_students(count)")
    .eq("id", id)
    .maybeSingle();
  if (!a) notFound();

  const questions = (a.questions as unknown as { count: number }[])[0]?.count ?? 0;
  const students = (a.assignment_students as unknown as { count: number }[])[0]?.count ?? 0;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8">
      <Link href="/assignments" className="text-sm text-primary">← Ко всем заданиям</Link>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <CircleCheck className="size-5 text-primary" /> Задание выдано
          </CardTitle>
          <CardDescription>
            {a.title} · сдать до {a.due_on} · вопросов: {questions} · учеников: {students}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {/* Готовое сообщение для WhatsApp — шаг 7 плана */}
          Сообщение для учеников появится здесь на следующем шаге.
        </CardContent>
      </Card>
    </main>
  );
}

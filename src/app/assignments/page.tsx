import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type Assignment = { id: string; title: string; due_on: string };

export default async function AssignmentsPage() {
  // Без входа — на /login (проверка на сервере, правило урока 3)
  const { supabase } = await requireUser();

  // RLS отдаёт только свои задания
  const { data: assignments } = await supabase
    .from("assignments")
    .select("id, title, due_on")
    .order("created_at", { ascending: false })
    .returns<Assignment[]>();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Задания</h1>
          <p className="text-muted-foreground">Домашка, которую ученики выполняют по ссылке.</p>
        </div>
        {!!assignments?.length && (
          <Button render={<Link href="/assignments/new" />} nativeButton={false} className="h-10">
            <Plus /> Создать задание
          </Button>
        )}
      </div>

      {!assignments?.length ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <ClipboardList className="size-10 text-muted-foreground" />
            <p className="text-lg font-medium">Заданий пока нет</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Создайте задание, отправьте ссылку в чат группы — и здесь будет видно, кто сдал.
            </p>
            <Button render={<Link href="/assignments/new" />} nativeButton={false} className="mt-2 h-10">
              <Plus /> Создать задание
            </Button>
          </CardContent>
        </Card>
      ) : (
        // Карточки «сдали N из M» — шаг 8 плана
        <Card className="py-0">
          <ul className="divide-y">
            {assignments.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="font-medium">{a.title}</span>
                <span className="text-sm text-muted-foreground">сдать до {a.due_on}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </main>
  );
}

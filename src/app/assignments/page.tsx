import Link from "next/link";
import { ClipboardList, ListChecks, MessageCircle, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { todayAlmaty } from "@/lib/assignment-input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

type Row = {
  id: string;
  title: string;
  due_on: string;
  // Сдача связана с заданием через «кому выдано» (assignment_id + student_id), поэтому идём через неё.
  // Сдача у ученика одна (unique в базе), поэтому приходит объектом или null, а не списком.
  assignment_students: { submissions: { status: "submitted" | "checked" } | null }[];
};

// «2026-12-02» → «2 декабря»
const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" });

export default async function AssignmentsPage() {
  // Без входа — на /login (проверка на сервере, правило урока 3)
  const { supabase } = await requireUser();

  // RLS отдаёт только свои задания и сдачи по ним
  const { data: assignments, error } = await supabase
    .from("assignments")
    .select("id, title, due_on, assignment_students(submissions(status))")
    .order("created_at", { ascending: false })
    .returns<Row[]>();

  // Ошибку не выдаём за «заданий нет» (полное состояние ошибки с «Повторить» — шаг 16 плана)
  if (error) {
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-8">
        <h1 className="text-3xl font-bold tracking-tight">Задания</h1>
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Не удалось загрузить задания. Обновите страницу.
          </CardContent>
        </Card>
      </main>
    );
  }

  const today = todayAlmaty();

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
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {assignments.map((a) => {
            const total = a.assignment_students.length;
            const subs = a.assignment_students.flatMap((s) => (s.submissions ? [s.submissions] : []));
            const submitted = subs.length; // «сдали» = есть сдача, проверена она или нет
            const waiting = subs.filter((s) => s.status === "submitted").length;
            const overdue = a.due_on < today;
            return (
              <li key={a.id}>
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle className="leading-snug">{a.title}</CardTitle>
                    <CardDescription className="flex flex-wrap items-center gap-1.5">
                      сдать до {shortDate(a.due_on)}
                      {overdue && <Badge variant="outline">срок прошёл</Badge>}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-1.5 text-sm">
                    <p>
                      Сдали <span className="font-semibold">{submitted} из {total}</span>
                    </p>
                    {waiting > 0 ? (
                      <Badge className="w-fit">{waiting} ждут проверки</Badge>
                    ) : (
                      <span className="text-muted-foreground">{submitted > 0 ? "Всё проверено" : "Сдач пока нет"}</span>
                    )}
                  </CardContent>
                  <CardFooter className="mt-auto flex flex-wrap gap-2">
                    <Button size="sm" render={<Link href={`/assignments/${a.id}`} />} nativeButton={false}>
                      <ListChecks /> Результаты
                    </Button>
                    <Button size="sm" variant="outline" render={<Link href={`/assignments/${a.id}/send`} />} nativeButton={false}>
                      <MessageCircle /> Сообщение
                    </Button>
                  </CardFooter>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

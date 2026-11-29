import Link from "next/link";
import { notFound } from "next/navigation";
import { Inbox, MessageCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { failOnDbError } from "@/lib/db-errors";
import { todayAlmaty } from "@/lib/assignment-input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Submission = { status: "submitted" | "checked"; auto_score: number; max_auto: number; submitted_at: string };
type Row = {
  student_id: string;
  students: { id: string; full_name: string; phone: string | null } | null;
  // Одна сдача на ученика (unique в базе) — объект или null
  submissions: Submission | null;
};
type Assignment = { id: string; title: string; due_on: string; assignment_students: Row[] };

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" });

const submittedAt = (ts: string) =>
  new Date(ts).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Almaty" });

// Порядок в списке: сначала ждут проверки, потом не начали, потом проверенные
const rank = (s: Submission | null) => (s?.status === "submitted" ? 0 : !s ? 1 : 2);

export default async function AssignmentResultsPage({ params }: PageProps<"/assignments/[id]">) {
  const { id } = await params;
  const { supabase } = await requireUser();

  // RLS: чужое задание вернётся пустым — «не найдено»
  const { data: a, error } = await supabase
    .from("assignments")
    .select(
      "id, title, due_on, assignment_students(student_id, students(id, full_name, phone), submissions(status, auto_score, max_auto, submitted_at))"
    )
    .eq("id", id)
    .maybeSingle<Assignment>();
  failOnDbError(error, "задание");
  if (!a) notFound();

  const rows = [...a.assignment_students].sort(
    (x, y) => rank(x.submissions) - rank(y.submissions) || (x.students?.full_name ?? "").localeCompare(y.students?.full_name ?? "", "ru")
  );
  const total = rows.length;
  const submitted = rows.filter((r) => r.submissions).length;
  const waiting = rows.filter((r) => r.submissions?.status === "submitted").length;
  const overdue = a.due_on < todayAlmaty();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8">
      <Link href="/assignments" className="text-sm text-primary">← Ко всем заданиям</Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{a.title}</h1>
          <p className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
            сдать до {shortDate(a.due_on)}
            {overdue && <Badge variant="outline">срок прошёл</Badge>}
          </p>
        </div>
        {/* Когда никто не сдал, эта же кнопка есть в пустом состоянии ниже */}
        {submitted > 0 && (
          <Button variant="outline" render={<Link href={`/assignments/${a.id}/send`} />} nativeButton={false}>
            <MessageCircle /> Сообщение для учеников
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Badge variant="secondary">Сдали {submitted} из {total}</Badge>
        {waiting > 0 && <Badge>{waiting} ждут проверки</Badge>}
      </div>

      {submitted === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <Inbox className="size-10 text-muted-foreground" />
            <p className="text-lg font-medium">Пока никто не сдал</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Если ссылку ещё не отправили — вот готовое сообщение для чата группы.
            </p>
            <Button render={<Link href={`/assignments/${a.id}/send`} />} nativeButton={false} className="mt-1">
              <MessageCircle /> Сообщение для учеников
            </Button>
          </CardContent>
        </Card>
      )}

      <Card className="py-0">
        <CardHeader className="sr-only">
          <CardTitle>Ученики</CardTitle>
          <CardDescription>Статус сдачи по каждому ученику</CardDescription>
        </CardHeader>
        <ul className="divide-y">
          {rows.map((r) => {
            const s = r.submissions;
            const name = r.students?.full_name ?? "Ученик удалён";
            return (
              <li key={r.student_id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  {r.students ? (
                    <Link href={`/students/${r.student_id}`} className="font-medium hover:underline">
                      {name}
                    </Link>
                  ) : (
                    <span className="font-medium text-muted-foreground">{name}</span>
                  )}
                  <span className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                    {!s ? (
                      <>
                        <Badge variant="outline">Не начал</Badge>
                        {r.students && !r.students.phone && <span>· нет телефона, не сможет открыть</span>}
                      </>
                    ) : (
                      <>
                        <Badge variant={s.status === "checked" ? "secondary" : "default"}>
                          {s.status === "checked" ? "Проверено" : "Сдано"}
                        </Badge>
                        {s.max_auto > 0 && (
                          <span className="font-medium text-foreground">
                            {s.auto_score} из {s.max_auto}
                          </span>
                        )}
                        <span>· {submittedAt(s.submitted_at)}</span>
                      </>
                    )}
                  </span>
                </div>
                {s && (
                  <Button
                    size="sm"
                    variant={s.status === "submitted" ? "default" : "outline"}
                    render={<Link href={`/assignments/${a.id}/review/${r.student_id}`} />}
                    nativeButton={false}
                  >
                    {s.status === "submitted" ? "Проверить" : "Открыть"}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
    </main>
  );
}

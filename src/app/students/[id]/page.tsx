import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { failOnDbError } from "@/lib/db-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/native-select";
import { deleteStudent, updateStudent } from "../actions";

type HistoryRow = {
  assignment_id: string;
  assignments: { id: string; title: string; due_on: string; created_at: string } | null;
  // Одна сдача на ученика и задание — объект или null
  submissions: { status: "submitted" | "checked"; auto_score: number; max_auto: number } | null;
};

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" });

export default async function EditStudentPage({ params, searchParams }: PageProps<"/students/[id]">) {
  const { id } = await params;
  const { error } = await searchParams;
  const { supabase } = await requireUser();
  const { data: s, error: sErr } = await supabase.from("students").select("*").eq("id", id).maybeSingle();
  failOnDbError(sErr, "ученика");
  if (!s) notFound();
  const [{ data: periods }, { data: history, error: hErr }] = await Promise.all([
    supabase.from("periods").select("id, title").order("created_at", { ascending: false }),
    // Все задания, выданные этому ученику, со сдачей (RLS: только свои задания)
    supabase
      .from("assignment_students")
      .select("assignment_id, assignments(id, title, due_on, created_at), submissions(status, auto_score, max_auto)")
      .eq("student_id", id)
      .returns<HistoryRow[]>(),
  ]);

  failOnDbError(hErr, "задания ученика");

  const rows = (history ?? [])
    .filter((r) => r.assignments)
    .sort((x, y) => (y.assignments!.created_at > x.assignments!.created_at ? 1 : -1));
  const submittedCount = rows.filter((r) => r.submissions).length;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-8">
      <Link href="/students" className="text-sm text-primary">← Ко всем ученикам</Link>

      <div>
        {error === "phone" && (
          <p className="rounded-[var(--radius)] border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            Этот номер уже записан у другого ученика. Один номер — один ученик: иначе по ссылке задание сдаст не тот человек.
          </p>
        )}
        <h1 className="text-3xl font-bold tracking-tight">{s.full_name}</h1>
        <p className="text-muted-foreground">в потоке с {shortDate(s.joined_on)}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Задания</CardTitle>
          <CardDescription>
            {rows.length ? `Сдано ${submittedCount} из ${rows.length}` : "Заданий этому ученику пока не выдавали."}
          </CardDescription>
        </CardHeader>
        {rows.length > 0 && (
          <CardContent>
            <ul className="flex flex-col divide-y">
              {rows.map((r) => {
                const a = r.assignments!;
                const sub = r.submissions;
                return (
                  <li key={a.id} className="flex flex-wrap items-center gap-2 py-2.5">
                    <Link
                      href={sub ? `/assignments/${a.id}/review/${s.id}` : `/assignments/${a.id}`}
                      className="min-w-0 flex-1 font-medium hover:underline"
                    >
                      {a.title}
                    </Link>
                    <span className="text-sm text-muted-foreground">до {shortDate(a.due_on)}</span>
                    {!sub ? (
                      <Badge variant="outline">Не начал</Badge>
                    ) : (
                      <Badge variant={sub.status === "checked" ? "secondary" : "default"}>
                        {sub.status === "checked" ? "Проверено" : "Сдано"}
                        {sub.max_auto > 0 && ` · ${sub.auto_score} из ${sub.max_auto}`}
                      </Badge>
                    )}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Изменить ученика</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form action={updateStudent} className="flex flex-col gap-3">
            <input type="hidden" name="id" value={s.id} />
            <Label htmlFor="full_name">Имя и фамилия</Label>
            <Input id="full_name" name="full_name" required defaultValue={s.full_name} className="h-10 bg-card" />
            <Label htmlFor="target">Цель</Label>
            <Input id="target" name="target" defaultValue={s.target ?? ""} className="h-10 bg-card" />
            <Label htmlFor="phone">Телефон</Label>
            <Input id="phone" name="phone" type="tel" defaultValue={s.phone ?? ""} placeholder="+7 701 123 45 67" className="h-10 bg-card" />
            <p className="-mt-1 text-xs text-muted-foreground">По этому номеру ученик откроет задание по ссылке.</p>
            <Label htmlFor="joined_on">В потоке с</Label>
            <Input id="joined_on" name="joined_on" type="date" defaultValue={s.joined_on ?? ""} className="h-10 bg-card" />
            <Label htmlFor="contact">Контакт</Label>
            <Input id="contact" name="contact" defaultValue={s.contact ?? ""} className="h-10 bg-card" />
            <Label htmlFor="period_id">Поток</Label>
            <NativeSelect id="period_id" name="period_id" defaultValue={s.period_id ?? ""}>
              <option value="">Без потока</option>
              {periods?.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </NativeSelect>
            <Label htmlFor="notes">Заметки</Label>
            <Textarea id="notes" name="notes" defaultValue={s.notes ?? ""} className="bg-card" />
            <Button type="submit" className="mt-2 h-10">Сохранить</Button>
          </form>
          <form action={deleteStudent} className="flex flex-col gap-2">
            <input type="hidden" name="id" value={s.id} />
            {/* Требование 10: история ушедшего сохраняется — для этого его убирают из потока, а не удаляют */}
            <p className="text-xs text-muted-foreground">
              Удаление стирает и все сдачи ученика. Если ученик просто ушёл из группы — выберите «Без потока»: история останется.
            </p>
            <Button type="submit" variant="destructive" className="h-10 w-full">Удалить ученика</Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

import Link from "next/link";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/native-select";
import { addPeriod, addStudent, deletePeriod, deleteStudent } from "./actions";

type Period = { id: string; title: string; starts_on: string | null; ends_on: string | null };
type Student = {
  id: string;
  full_name: string;
  phone: string | null;
  joined_on: string;
  contact: string | null;
  target: string | null;
  notes: string | null;
  period_id: string | null;
};

export default async function StudentsPage({ searchParams }: PageProps<"/students">) {
  const { period, error: formError } = await searchParams;
  const { supabase } = await requireUser();

  const { data: periods } = await supabase
    .from("periods")
    .select("id, title, starts_on, ends_on")
    .order("created_at", { ascending: false })
    .returns<Period[]>();

  let q = supabase
    .from("students")
    .select("id, full_name, phone, joined_on, contact, target, notes, period_id")
    .order("created_at", { ascending: false });
  if (typeof period === "string" && period) q = q.eq("period_id", period);
  const { data: students, error } = await q.returns<Student[]>();
  // Сбой — не «учеников пока нет»: покажет error.tsx с «Повторить»
  if (error) throw new Error(`Не удалось загрузить учеников: ${error.message}`);

  const periodTitle = (id: string | null) => periods?.find((p) => p.id === id)?.title;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8">
      <div>
        {formError === "phone" && (
          <p className="rounded-[var(--radius)] border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            Этот номер уже записан у другого ученика. Один номер — один ученик: иначе по ссылке задание сдаст не тот человек.
          </p>
        )}
        <h1 className="text-3xl font-bold tracking-tight">Мои ученики</h1>
        <p className="text-muted-foreground">Ученики, сгруппированные по потокам.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Список */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={!period ? "default" : "outline"} render={<Link href="/students" />} nativeButton={false}>
              Все потоки
            </Button>
            {periods?.map((p) => (
              <Button key={p.id} size="sm" variant={period === p.id ? "default" : "outline"} render={<Link href={`/students?period=${p.id}`} />} nativeButton={false}>
                {p.title}
              </Button>
            ))}
          </div>

          {!students?.length ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
                <Users className="size-8" />
                Учеников пока нет. Добавьте первого в форме справа.
              </CardContent>
            </Card>
          ) : (
            <Card className="py-0">
              <ul className="divide-y">
                {students.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="font-medium">{s.full_name}</span>
                      <span className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                        {s.target && <Badge variant="secondary">{s.target}</Badge>}
                        {periodTitle(s.period_id) && <Badge variant="outline">{periodTitle(s.period_id)}</Badge>}
                        {s.phone && <span>{s.phone}</span>}
                        {s.contact && <span>{s.contact}</span>}
                        <span>· в потоке с {s.joined_on}</span>
                      </span>
                    </div>
                    <Button size="sm" variant="outline" render={<Link href={`/students/${s.id}`} />} nativeButton={false} aria-label="Изменить">
                      <Pencil />
                    </Button>
                    <form action={deleteStudent}>
                      <input type="hidden" name="id" value={s.id} />
                      <Button size="sm" variant="outline" type="submit" aria-label="Удалить">
                        <Trash2 />
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </section>

        {/* Формы */}
        <aside className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Добавить ученика</CardTitle>
              <CardDescription>Появится в списке сразу после сохранения.</CardDescription>
            </CardHeader>
            <CardContent>
              <form action={addStudent} className="flex flex-col gap-3">
                <Label htmlFor="full_name">Имя и фамилия</Label>
                <Input id="full_name" name="full_name" required placeholder="Аружан Серикова" className="h-10 bg-card" />
                <Label htmlFor="target">Цель</Label>
                <Input id="target" name="target" placeholder="IELTS 7.0 / B2" className="h-10 bg-card" />
                <Label htmlFor="phone">Телефон</Label>
                <Input id="phone" name="phone" type="tel" placeholder="+7 701 123 45 67" className="h-10 bg-card" />
                <p className="-mt-1 text-xs text-muted-foreground">По этому номеру ученик откроет задание по ссылке.</p>
                <Label htmlFor="joined_on">В потоке с</Label>
                <Input id="joined_on" name="joined_on" type="date" className="h-10 bg-card" aria-describedby="joined_on_hint" />
                <p id="joined_on_hint" className="-mt-1 text-xs text-muted-foreground">Если не указать — сегодня.</p>
                <Label htmlFor="contact">Контакт</Label>
                <Input id="contact" name="contact" placeholder="WhatsApp или почта" className="h-10 bg-card" />
                <Label htmlFor="period_id">Поток</Label>
                <NativeSelect id="period_id" name="period_id" defaultValue={typeof period === "string" ? period : ""}>
                  <option value="">Без потока</option>
                  {periods?.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </NativeSelect>
                <Button type="submit" className="mt-2 h-10">
                  <Plus /> Добавить ученика
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Потоки</CardTitle>
              <CardDescription>Период работы с группой — вместо отдельной таблицы на каждый сезон.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {periods?.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 text-sm">
                  <span>
                    {p.title}
                    {p.starts_on && <span className="text-muted-foreground"> · с {p.starts_on}</span>}
                  </span>
                  <form action={deletePeriod}>
                    <input type="hidden" name="id" value={p.id} />
                    <Button size="sm" variant="ghost" type="submit" aria-label="Удалить поток">
                      <Trash2 />
                    </Button>
                  </form>
                </div>
              ))}
              <form action={addPeriod} className="flex flex-col gap-2">
                <Input name="title" required placeholder="Поток ноябрь–январь" className="h-10 bg-card" />
                <div className="flex gap-2">
                  <Input name="starts_on" type="date" className="h-10 bg-card" aria-label="Начало" />
                  <Input name="ends_on" type="date" className="h-10 bg-card" aria-label="Конец" />
                </div>
                <Button type="submit" variant="outline" className="h-10">
                  <Plus /> Добавить поток
                </Button>
              </form>
            </CardContent>
          </Card>
        </aside>
      </div>
    </main>
  );
}

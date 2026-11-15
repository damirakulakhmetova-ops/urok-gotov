import Link from "next/link";
import { Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Lesson } from "@/lib/lessons";
import { addLesson, deleteLesson } from "./actions";
import { LessonFields } from "./lesson-fields";

export default async function AdminLessonsPage() {
  const { supabase } = await requireAdmin();
  const { data: lessons } = await supabase
    .from("lessons")
    .select("id, title, course, level, skill, minutes, description, has_homework")
    .order("created_at", { ascending: false })
    .returns<Lesson[]>();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8">
      <div className="flex items-center gap-3">
        <ShieldCheck className="size-7 text-primary" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Библиотека уроков</h1>
          <p className="text-muted-foreground">Раздел администратора: добавление, изменение и удаление уроков.</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Card className="py-0">
          <ul className="divide-y">
            {lessons?.map((l) => (
              <li key={l.id} className="flex items-center gap-3 px-4 py-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-medium">{l.title}</span>
                  <span className="flex flex-wrap gap-1.5">
                    <Badge>{l.course}</Badge>
                    <Badge variant="secondary">{l.level}</Badge>
                    <Badge variant="outline">{l.skill}</Badge>
                  </span>
                </div>
                <Button size="sm" variant="outline" render={<Link href={`/admin/lessons/${l.id}`} />} nativeButton={false} aria-label="Изменить">
                  <Pencil />
                </Button>
                <form action={deleteLesson}>
                  <input type="hidden" name="id" value={l.id} />
                  <Button size="sm" variant="outline" type="submit" aria-label="Удалить">
                    <Trash2 />
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Добавить урок</CardTitle>
            <CardDescription>Урок сразу появится в библиотеке на главной.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={addLesson} className="flex flex-col gap-3">
              <LessonFields />
              <Button type="submit" className="mt-2 h-10">
                <Plus /> Добавить урок
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

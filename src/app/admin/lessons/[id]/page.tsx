import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Lesson } from "@/lib/lessons";
import { deleteLesson, updateLesson } from "../actions";
import { LessonFields } from "../lesson-fields";

export default async function EditLessonPage({ params }: PageProps<"/admin/lessons/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, title, course, level, skill, minutes, description, has_homework")
    .eq("id", id)
    .maybeSingle<Lesson>();
  if (!lesson) notFound();

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-8">
      <Link href="/admin/lessons" className="text-sm text-primary">← Ко всем урокам</Link>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Изменить урок</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form action={updateLesson} className="flex flex-col gap-3">
            <input type="hidden" name="id" value={lesson.id} />
            <LessonFields lesson={lesson} />
            <Button type="submit" className="mt-2 h-10">Сохранить</Button>
          </form>
          <form action={deleteLesson}>
            <input type="hidden" name="id" value={lesson.id} />
            <Button type="submit" variant="destructive" className="h-10 w-full">Удалить урок</Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

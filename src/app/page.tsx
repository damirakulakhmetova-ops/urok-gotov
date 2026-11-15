import { LessonLibrary } from "@/components/lesson-library";
import { createClient } from "@/lib/supabase/server";
import type { Lesson } from "@/lib/lessons";

export default async function Home({ searchParams }: PageProps<"/">) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data: lessons } = await supabase
    .from("lessons")
    .select("id, title, course, level, skill, minutes, description, has_homework")
    .order("created_at", { ascending: true })
    .returns<Lesson[]>();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 md:py-12">
      {error === "not-admin" && (
        <p className="rounded-[var(--radius)] border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          Этот раздел доступен только администратору.
        </p>
      )}
      <div className="flex max-w-2xl flex-col gap-3">
        <p className="text-sm font-medium text-primary">Для преподавателей английского и IELTS</p>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          Готовые уроки — назначьте ученикам за минуту
        </h1>
        <p className="text-muted-foreground md:text-lg">
          Не тратьте вечера на подготовку: план урока, материалы и домашнее задание уже собраны.
          Выберите урок и отправьте его своей группе.
        </p>
      </div>
      <LessonLibrary lessons={lessons ?? []} />
    </main>
  );
}

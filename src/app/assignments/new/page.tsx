import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { todayAlmaty } from "@/lib/assignment-input";
import { AssignmentForm, type FormLesson, type FormPeriod, type FormStudent } from "./assignment-form";

export default async function NewAssignmentPage({ searchParams }: PageProps<"/assignments/new">) {
  const { lesson } = await searchParams;
  const { supabase } = await requireUser();

  // Уроки — общая библиотека; потоки и ученики — только свои (RLS)
  const [{ data: lessons }, { data: periods }, { data: students }] = await Promise.all([
    supabase.from("lessons").select("id, title, course, level").order("course").order("title").returns<FormLesson[]>(),
    supabase.from("periods").select("id, title").order("created_at", { ascending: false }).returns<FormPeriod[]>(),
    supabase.from("students").select("id, full_name, period_id, phone").order("full_name").returns<FormStudent[]>(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8">
      <Link href="/assignments" className="text-sm text-primary">← Ко всем заданиям</Link>
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Новое задание</h1>
        <p className="text-muted-foreground">Ученики откроют его по ссылке и своему номеру телефона.</p>
      </div>
      <AssignmentForm
        lessons={lessons ?? []}
        // Пришли с карточки урока на главной: урок уже выбран
        initialLessonId={typeof lesson === "string" && (lessons ?? []).some((l) => l.id === lesson) ? lesson : ""}
        periods={periods ?? []}
        students={students ?? []}
        // «Сдать до» по умолчанию — через 3 дня, по времени Казахстана
        defaultDueOn={todayAlmaty(3)}
        today={todayAlmaty()}
      />
    </main>
  );
}

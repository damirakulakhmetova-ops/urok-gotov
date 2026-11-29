import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { AssignmentForm, type FormLesson, type FormPeriod, type FormStudent } from "./assignment-form";

// «Сегодня + 3 дня» по времени Казахстана, а не сервера (Vercel живёт в UTC)
function defaultDueOn() {
  const d = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  return d.toLocaleDateString("sv-SE", { timeZone: "Asia/Almaty" }); // YYYY-MM-DD
}

function today() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Almaty" });
}

export default async function NewAssignmentPage() {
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
        periods={periods ?? []}
        students={students ?? []}
        defaultDueOn={defaultDueOn()}
        today={today()}
      />
    </main>
  );
}

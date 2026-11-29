import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { failOnDbError } from "@/lib/db-errors";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SendMessage } from "./send-message";

// «2026-12-02» → «среда, 2 декабря». Дата без времени, поэтому считаем в UTC — день не сдвинется.
function humanDate(isoDate: string) {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

// Адрес сайта из запроса: на localhost — localhost, на Vercel — домен, с которого открыли
async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "urok-gotov.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function SendAssignmentPage({ params }: PageProps<"/assignments/[id]/send">) {
  const { id } = await params;
  const { supabase } = await requireUser();

  // RLS: чужое задание вернётся пустым — показываем «не найдено»
  const { data: a, error } = await supabase
    .from("assignments")
    .select("id, title, due_on, public_code, questions(count), assignment_students(count)")
    .eq("id", id)
    .maybeSingle();
  failOnDbError(error, "задание");
  if (!a) notFound();

  const questions = (a.questions as unknown as { count: number }[])[0]?.count ?? 0;
  const students = (a.assignment_students as unknown as { count: number }[])[0]?.count ?? 0;
  const link = `${await siteOrigin()}/t/${a.public_code}`;

  const message = [
    `Домашнее задание: ${a.title}`,
    `Сдать до: ${humanDate(a.due_on)}`,
    "",
    link,
    "",
    "Откройте ссылку и введите свой номер телефона. Ответьте на вопросы и нажмите «Сдать задание».",
  ].join("\n");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8">
      <Link href="/assignments" className="text-sm text-primary">← Ко всем заданиям</Link>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <CircleCheck className="size-5 text-primary" /> Задание выдано
          </CardTitle>
          <CardDescription>
            {a.title} · вопросов: {questions} · учеников: {students}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SendMessage initialMessage={message} resultsHref={`/assignments/${a.id}`} />
        </CardContent>
      </Card>
    </main>
  );
}

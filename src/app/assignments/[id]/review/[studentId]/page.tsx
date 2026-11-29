import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheck, CircleX } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { failOnDbError } from "@/lib/db-errors";
import type { StudentAnswer } from "@/lib/student-assignment";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ReviewForm } from "./review-form";

type Question = { id: string; position: number; kind: "choice" | "text"; text: string; options: string[] | null; correct_index: number | null };
type Submission = {
  answers: StudentAnswer[];
  auto_score: number;
  max_auto: number;
  status: "submitted" | "checked";
  teacher_comment: string | null;
  submitted_at: string;
};

const when = (ts: string) =>
  new Date(ts).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Almaty" });

export default async function ReviewPage({ params }: PageProps<"/assignments/[id]/review/[studentId]">) {
  const { id, studentId } = await params;
  const { supabase } = await requireUser();

  // Всё под RLS преподавателя: чужое задание или ученик без сдачи → «не найдено»
  const [{ data: a, error: aErr }, { data: student, error: sErr }, { data: sub, error: subErr }] = await Promise.all([
    supabase
      .from("assignments")
      .select("id, title, questions(id, position, kind, text, options, correct_index)")
      .eq("id", id)
      .maybeSingle<{ id: string; title: string; questions: Question[] }>(),
    supabase.from("students").select("id, full_name").eq("id", studentId).maybeSingle<{ id: string; full_name: string }>(),
    supabase
      .from("submissions")
      .select("answers, auto_score, max_auto, status, teacher_comment, submitted_at")
      .eq("assignment_id", id)
      .eq("student_id", studentId)
      .maybeSingle<Submission>(),
  ]);
  failOnDbError(aErr ?? sErr ?? subErr, "сдачу");
  if (!a || !student || !sub) notFound();

  const questions = [...a.questions].sort((x, y) => x.position - y.position);
  const answerFor = (qid: string) => sub.answers.find((x) => x.question_id === qid);
  const hasText = questions.some((q) => q.kind === "text");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8">
      <Link href={`/assignments/${a.id}`} className="text-sm text-primary">← К результатам</Link>

      <div>
        <p className="text-muted-foreground">{a.title}</p>
        <h1 className="text-3xl font-bold tracking-tight">{student.full_name}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant={sub.status === "checked" ? "secondary" : "default"}>
            {sub.status === "checked" ? "Проверено" : "Сдано"}
          </Badge>
          {sub.max_auto > 0 && (
            <span className="font-medium text-foreground">
              Выбор ответа: {sub.auto_score} из {sub.max_auto}
            </span>
          )}
          <span>· сдано {when(sub.submitted_at)}</span>
        </p>
      </div>

      <ol className="flex flex-col gap-4">
        {questions.map((q, i) => {
          const ans = answerFor(q.id);
          return (
            <li key={q.id}>
              <Card>
                <CardHeader>
                  <CardDescription>
                    Вопрос {i + 1} · {q.kind === "choice" ? "выбор ответа" : "письменный"}
                  </CardDescription>
                  <CardTitle className="leading-snug whitespace-pre-line">{q.text}</CardTitle>
                </CardHeader>
                <CardContent>
                  {q.kind === "choice" ? (
                    <ul className="flex flex-col gap-1.5">
                      {(q.options ?? []).map((opt, oi) => {
                        const chosen = ans?.kind === "choice" && ans.choice === oi;
                        const right = q.correct_index === oi;
                        return (
                          <li
                            key={oi}
                            className={cn(
                              "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                              chosen && right && "border-primary bg-primary/5",
                              chosen && !right && "border-destructive bg-destructive/5"
                            )}
                          >
                            {chosen ? (
                              right ? (
                                <CircleCheck className="size-4 shrink-0 text-primary" />
                              ) : (
                                <CircleX className="size-4 shrink-0 text-destructive" />
                              )
                            ) : (
                              <span className="size-4 shrink-0" />
                            )}
                            <span className="flex-1">{opt}</span>
                            {chosen && <span className="text-xs text-muted-foreground">ответ ученика</span>}
                            {right && <Badge variant="outline">правильный</Badge>}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="rounded-lg bg-muted px-3 py-2 whitespace-pre-line">
                      {ans?.kind === "text" && ans.text ? ans.text : <span className="text-muted-foreground">— без ответа —</span>}
                    </p>
                  )}
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ol>

      <ReviewForm
        assignmentId={a.id}
        studentId={student.id}
        initialComment={sub.teacher_comment ?? ""}
        alreadyChecked={sub.status === "checked"}
        hint={hasText ? "Ученик увидит комментарий по своей ссылке." : "Письменных вопросов нет — комментарий можно не писать."}
      />
    </main>
  );
}

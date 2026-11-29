"use client";

import { useState, useTransition } from "react";
import { CircleAlert, ExternalLink, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { studentErrorText, type StudentAssignment } from "@/lib/student-assignment";
import { submitAssignment } from "./actions";

const humanDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

export function QuestionsForm({
  code,
  phone,
  data,
  onSubmitted,
}: {
  code: string;
  phone: string;
  data: StudentAssignment;
  onSubmitted: (next: StudentAssignment) => void;
}) {
  const [choices, setChoices] = useState<Record<string, number>>({});
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const { assignment, student, questions } = data;
  const unanswered = questions.filter((q) => q.kind === "choice" && choices[q.id] === undefined);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setTried(true);
    if (unanswered.length) {
      setError(studentErrorText.unanswered);
      document.getElementById(`q-${unanswered[0].id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const res = await submitAssignment(code, phone, { ...texts, ...choices });
        if (res.ok) onSubmitted(res.data);
        else setError(res.error);
      } catch {
        setError(studentErrorText.network);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardDescription>Здравствуйте, {student.full_name}!</CardDescription>
          <CardTitle className="text-2xl leading-snug">{assignment.title}</CardTitle>
          <CardDescription>
            Сдать до {humanDate(assignment.due_on)}
            {assignment.lesson_title && <> · урок «{assignment.lesson_title}»</>}
          </CardDescription>
        </CardHeader>
        {assignment.material_url && (
          <CardContent>
            <a
              href={assignment.material_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              <ExternalLink className="size-4" /> Материал к заданию
            </a>
          </CardContent>
        )}
      </Card>

      {questions.map((q, i) => {
        const missing = tried && q.kind === "choice" && choices[q.id] === undefined;
        return (
          <Card key={q.id} id={`q-${q.id}`} className={cn(missing && "ring-2 ring-destructive")}>
            <CardContent className="flex flex-col gap-3">
              <fieldset className="flex flex-col gap-3" aria-invalid={missing} aria-describedby={missing ? `q-${q.id}-err` : undefined}>
                <legend className="mb-2 text-base font-medium whitespace-pre-line">
                  <span className="text-muted-foreground">{i + 1}. </span>
                  {q.text}
                </legend>

                {q.kind === "choice" ? (
                  <div className="flex flex-col gap-2">
                    {(q.options ?? []).map((opt, oi) => (
                      <label
                        key={oi}
                        className={cn(
                          "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-base transition-colors hover:bg-muted",
                          choices[q.id] === oi && "border-primary bg-primary/5"
                        )}
                      >
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          checked={choices[q.id] === oi}
                          onChange={() => {
                            setChoices((c) => ({ ...c, [q.id]: oi }));
                            setError(null);
                          }}
                          className="size-4 shrink-0 accent-[var(--brand-primary)]"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                ) : (
                  <Textarea
                    value={texts[q.id] ?? ""}
                    onChange={(e) => setTexts((t) => ({ ...t, [q.id]: e.target.value }))}
                    placeholder="Ваш ответ"
                    aria-label={`Ответ на вопрос ${i + 1}`}
                    maxLength={5000}
                    className="min-h-28 bg-card text-base"
                  />
                )}
              </fieldset>
              {missing && (
                <p id={`q-${q.id}-err`} className="flex items-center gap-1.5 text-sm text-destructive">
                  <CircleAlert className="size-4 shrink-0" /> Выберите ответ
                </p>
              )}
            </CardContent>
          </Card>
        );
      })}

      {error && (
        <p role="alert" className="flex items-start gap-1.5 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <CircleAlert className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}

      <p className="text-sm text-muted-foreground">После сдачи изменить ответы нельзя.</p>
      <Button type="submit" className="h-12 text-base" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <Send />}
        {pending ? "Отправляю…" : "Сдать задание"}
      </Button>
    </form>
  );
}

import { CircleCheck, CircleX, MessageSquareText, PartyPopper } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { StudentAssignment } from "@/lib/student-assignment";

// Итог ученика: баллы за выбор ответа, его ответы и (после проверки) комментарий преподавателя
export function ResultView({ data }: { data: StudentAssignment }) {
  const { assignment, questions, submission } = data;
  if (!submission) return null;

  const hasText = questions.some((q) => q.kind === "text");
  const checked = submission.status === "checked";
  const answerFor = (id: string) => submission.answers.find((a) => a.question_id === id);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="items-center text-center">
          <PartyPopper className="mx-auto size-10 text-primary" />
          <CardTitle className="text-2xl">
            Сдано!
            {submission.max_auto > 0 && (
              <>
                {" "}
                {submission.auto_score} из {submission.max_auto}
              </>
            )}
          </CardTitle>
          <CardDescription>{assignment.title}</CardDescription>
          <div className="mx-auto mt-1">
            {checked ? (
              <Badge>Проверено</Badge>
            ) : hasText ? (
              <Badge variant="secondary">Письменные ответы проверит преподаватель</Badge>
            ) : (
              <Badge variant="secondary">Ждёт проверки</Badge>
            )}
          </div>
        </CardHeader>
      </Card>

      {checked && submission.teacher_comment && (
        <Card className="border-primary/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquareText className="size-5 text-primary" /> Комментарий преподавателя
            </CardTitle>
          </CardHeader>
          <CardContent className="whitespace-pre-line">{submission.teacher_comment}</CardContent>
        </Card>
      )}

      {!checked && hasText && (
        <p className="text-center text-sm text-muted-foreground">
          Откройте эту ссылку позже — после проверки здесь появится комментарий.
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Ваши ответы</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="flex flex-col gap-4">
            {questions.map((q, i) => {
              const a = answerFor(q.id);
              return (
                <li key={q.id} className="flex flex-col gap-1">
                  <p className="font-medium whitespace-pre-line">
                    <span className="text-muted-foreground">{i + 1}. </span>
                    {q.text}
                  </p>
                  {a?.kind === "choice" ? (
                    <p className="flex items-center gap-1.5 text-sm">
                      {a.correct ? (
                        <CircleCheck className="size-4 shrink-0 text-primary" aria-label="верно" />
                      ) : (
                        <CircleX className="size-4 shrink-0 text-destructive" aria-label="неверно" />
                      )}
                      {q.options?.[a.choice]}
                      <span className="text-muted-foreground">· {a.correct ? "верно" : "неверно"}</span>
                    </p>
                  ) : a?.kind === "text" ? (
                    <p className="text-sm whitespace-pre-line text-muted-foreground">
                      {a.text || "— без ответа —"}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

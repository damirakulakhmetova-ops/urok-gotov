"use client";

import { ArrowDown, ArrowUp, CircleAlert, ListChecks, PenLine, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

// Вопрос в черновике. key — только для React, в базу не идёт.
export type DraftQuestion =
  | { key: string; kind: "choice"; text: string; options: string[]; correct: number | null }
  | { key: string; kind: "text"; text: string };

const newKey = () => crypto.randomUUID();

export const emptyChoice = (): DraftQuestion => ({ key: newKey(), kind: "choice", text: "", options: ["", ""], correct: null });
export const emptyText = (): DraftQuestion => ({ key: newKey(), kind: "text", text: "" });

// Проверка одного вопроса: те же правила, что в базе (миграция шага 2)
export function questionError(q: DraftQuestion): string | undefined {
  if (!q.text.trim()) return "Напишите текст вопроса";
  if (q.kind === "choice") {
    if (q.options.length < 2) return "Нужно минимум 2 варианта ответа";
    if (q.options.some((o) => !o.trim())) return "Заполните все варианты или удалите пустые";
    if (q.correct === null || q.correct >= q.options.length) return "Не отмечен правильный вариант";
  }
  return undefined;
}

export function QuestionsEditor({
  questions,
  onChange,
  showErrors,
  listError,
}: {
  questions: DraftQuestion[];
  onChange: (next: DraftQuestion[]) => void;
  showErrors: boolean;
  listError?: string;
}) {
  const update = (key: string, patch: (q: DraftQuestion) => DraftQuestion) =>
    onChange(questions.map((q) => (q.key === key ? patch(q) : q)));

  const remove = (key: string) => onChange(questions.filter((q) => q.key !== key));

  const move = (index: number, dir: -1 | 1) => {
    const to = index + dir;
    if (to < 0 || to >= questions.length) return;
    const next = [...questions];
    [next[index], next[to]] = [next[to], next[index]];
    onChange(next);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Вопросы</CardTitle>
        <CardDescription>
          Выбор ответа проверяется сам. Письменный ответ проверяете вы.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {questions.length === 0 && (
          <p className="text-sm text-muted-foreground">Вопросов пока нет. Добавьте первый.</p>
        )}

        {questions.map((q, i) => {
          const err = showErrors ? questionError(q) : undefined;
          const errId = `q-${q.key}-error`;
          return (
            <fieldset
              key={q.key}
              className="flex flex-col gap-3 rounded-lg border p-3 aria-invalid:border-destructive"
              aria-invalid={!!err}
              aria-describedby={err ? errId : undefined}
            >
              <div className="flex flex-wrap items-center gap-2">
                <legend className="font-medium">Вопрос {i + 1}</legend>
                <Badge variant="secondary">
                  {q.kind === "choice" ? (
                    <>
                      <ListChecks /> выбор ответа
                    </>
                  ) : (
                    <>
                      <PenLine /> письменный
                    </>
                  )}
                </Badge>
                <div className="ml-auto flex gap-1">
                  <Button type="button" size="sm" variant="ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Поднять вопрос ${i + 1}`}>
                    <ArrowUp />
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => move(i, 1)} disabled={i === questions.length - 1} aria-label={`Опустить вопрос ${i + 1}`}>
                    <ArrowDown />
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => remove(q.key)} aria-label={`Удалить вопрос ${i + 1}`}>
                    <Trash2 />
                  </Button>
                </div>
              </div>

              <Label htmlFor={`q-${q.key}-text`} className="sr-only">Текст вопроса {i + 1}</Label>
              <Textarea
                id={`q-${q.key}-text`}
                value={q.text}
                onChange={(e) => update(q.key, (x) => ({ ...x, text: e.target.value }))}
                placeholder={q.kind === "choice" ? "She ___ in Almaty since 2020." : "Напишите 3 предложения о том, что вы уже сделали сегодня."}
                className="min-h-16 bg-card"
              />

              {q.kind === "choice" && (
                <div className="flex flex-col gap-2" role="radiogroup" aria-label={`Правильный ответ на вопрос ${i + 1}`}>
                  <p className="text-xs text-muted-foreground">Отметьте правильный вариант</p>
                  {q.options.map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`q-${q.key}-correct`}
                        checked={q.correct === oi}
                        onChange={() => update(q.key, (x) => (x.kind === "choice" ? { ...x, correct: oi } : x))}
                        aria-label={`Вариант ${oi + 1} правильный`}
                        className="size-4 shrink-0 accent-[var(--brand-primary)]"
                      />
                      <Input
                        value={opt}
                        onChange={(e) =>
                          update(q.key, (x) =>
                            x.kind === "choice" ? { ...x, options: x.options.map((o, j) => (j === oi ? e.target.value : o)) } : x
                          )
                        }
                        placeholder={`Вариант ${oi + 1}`}
                        aria-label={`Вариант ${oi + 1}`}
                        className="h-9 bg-card"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={q.options.length <= 2}
                        onClick={() =>
                          update(q.key, (x) => {
                            if (x.kind !== "choice") return x;
                            // Сдвигаем отметку правильного, чтобы она не «перепрыгнула» на другой вариант
                            const correct =
                              x.correct === null || x.correct === oi ? null : x.correct > oi ? x.correct - 1 : x.correct;
                            return { ...x, options: x.options.filter((_, j) => j !== oi), correct };
                          })
                        }
                        aria-label={`Удалить вариант ${oi + 1}`}
                      >
                        <X />
                      </Button>
                    </div>
                  ))}
                  {q.options.length < 6 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="w-fit"
                      onClick={() => update(q.key, (x) => (x.kind === "choice" ? { ...x, options: [...x.options, ""] } : x))}
                    >
                      <Plus /> Вариант
                    </Button>
                  )}
                </div>
              )}

              {err && (
                <p id={errId} className="flex items-center gap-1.5 text-sm text-destructive">
                  <CircleAlert className="size-4 shrink-0" /> {err}
                </p>
              )}
            </fieldset>
          );
        })}

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => onChange([...questions, emptyChoice()])}>
            <ListChecks /> Вопрос с выбором
          </Button>
          <Button type="button" variant="outline" onClick={() => onChange([...questions, emptyText()])}>
            <PenLine /> Письменный вопрос
          </Button>
        </div>

        {listError && (
          <p className="flex items-center gap-1.5 text-sm text-destructive">
            <CircleAlert className="size-4 shrink-0" /> {listError}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

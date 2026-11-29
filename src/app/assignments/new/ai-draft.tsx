"use client";

import { useState, useTransition } from "react";
import { CircleAlert, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { QuestionInput } from "@/lib/assignment-input";
import { generateQuestionDraft } from "./ai-actions";

const MAX_DESCRIPTION = 2000;

export function AiDraft({ onDraft }: { onDraft: (questions: QuestionInput[]) => void }) {
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onGenerate() {
    // Пока идёт генерация, повторное нажатие ничего не делает (спека, раздел 7)
    if (pending) return;
    setError(null);
    setNote(null);
    startTransition(async () => {
      try {
        const res = await generateQuestionDraft(description);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onDraft(res.questions);
        setNote(
          `Добавлено вопросов: ${res.questions.length}. Проверьте и поправьте их ниже.` +
            (res.dropped > 0 ? ` Ещё ${res.dropped} ИИ составил с ошибкой — их не добавила.` : "")
        );
      } catch {
        setError("Нет связи с сервером. Попробуйте ещё раз или создайте вопросы вручную.");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="size-5 text-primary" /> Черновик вопросов от ИИ
        </CardTitle>
        <CardDescription>
          Опишите задание своими словами — ИИ предложит 3–10 вопросов. Их можно поправить или собрать вопросы вручную ниже.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Label htmlFor="ai-description" className="sr-only">Описание задания для ИИ</Label>
        <Textarea
          id="ai-description"
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            setError(null);
          }}
          maxLength={MAX_DESCRIPTION}
          placeholder="Present Perfect vs Past Simple, уровень B1. 5 вопросов с выбором ответа и 1 письменный: рассказать, что успел сделать за неделю."
          aria-invalid={!!error}
          aria-describedby={error ? "ai-error" : note ? "ai-note" : undefined}
          className="min-h-24 bg-card"
          disabled={pending}
        />
        {error && (
          <p id="ai-error" role="alert" className="flex items-start gap-1.5 text-sm text-destructive">
            <CircleAlert className="mt-0.5 size-4 shrink-0" /> {error}
          </p>
        )}
        {note && !error && (
          <p id="ai-note" role="status" className="text-sm text-muted-foreground">
            {note}
          </p>
        )}
        <Button
          type="button"
          variant="outline"
          className="h-10 w-fit"
          onClick={onGenerate}
          disabled={pending || description.trim().length < 10}
          aria-busy={pending}
        >
          {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
          {pending ? "Собираю вопросы…" : "Собрать черновик вопросов"}
        </Button>
      </CardContent>
    </Card>
  );
}

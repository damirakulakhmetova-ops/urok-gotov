"use client";

import { useRef, useState, useTransition } from "react";
import { CircleAlert, ImagePlus, Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { QuestionInput } from "@/lib/assignment-input";
import { generateQuestionDraft } from "./ai-actions";
import { DictateButton } from "./dictate-button";

const MAX_DESCRIPTION = 2000;
const MAX_IMAGE_DATA_URL = 900_000; // как на сервере: лимит серверного действия 1 МБ

// Фото страницы с телефона весит 3–8 МБ — уменьшаем в браузере до 1600 px и сжимаем в JPEG.
// Картинка дальше уходит только в DeepSeek; мы её не храним (спека, раздел 9).
async function shrinkImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  for (const [side, quality] of [[1600, 0.85], [1280, 0.75], [1024, 0.7]] as const) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length <= MAX_IMAGE_DATA_URL) return url;
  }
  throw new Error("too big");
}

export function AiDraft({ onDraft }: { onDraft: (questions: QuestionInput[]) => void }) {
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  async function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // чтобы можно было выбрать тот же файл ещё раз
    if (!file) return;
    setError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Подойдёт картинка JPEG, PNG или WebP.");
      return;
    }
    try {
      setImage(await shrinkImage(file));
      setImageName(file.name);
    } catch {
      setError("Не получилось прочитать картинку. Попробуйте другой файл.");
    }
  }

  const canGenerate = description.trim().length >= 10 || !!image;

  function onGenerate() {
    // Пока идёт генерация, повторное нажатие ничего не делает (спека, раздел 7)
    if (pending) return;
    setError(null);
    setNote(null);
    startTransition(async () => {
      try {
        const res = await generateQuestionDraft(description, image ?? undefined);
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
          Опишите задание своими словами (можно голосом) и, если удобно, приложите скриншот страницы учебника — ИИ предложит 3–10 вопросов. Их можно поправить или собрать вопросы вручную ниже.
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
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={onPickImage}
        />
        {image ? (
          <div className="flex items-center gap-3 rounded-lg border p-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- локальное превью data:-картинки, оптимизировать нечего */}
            <img src={image} alt="Скриншот страницы учебника" className="size-16 rounded-md object-cover" />
            <span className="min-w-0 flex-1 truncate text-sm">{imageName}</span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() => {
                setImage(null);
                setImageName(null);
              }}
              aria-label="Убрать скриншот"
            >
              <X /> Убрать
            </Button>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-1">
          {/* Кнопки нет, если браузер не умеет распознавать речь (Firefox) */}
          <DictateButton
            disabled={pending}
            onText={(phrase) => {
              setError(null);
              setDescription((d) => {
                const next = d.trim() ? `${d.trimEnd()} ${phrase}` : phrase;
                return next.slice(0, MAX_DESCRIPTION);
              });
            }}
            onError={setError}
          />
          {!image && (
            <Button type="button" variant="ghost" className="w-fit" disabled={pending} onClick={() => fileRef.current?.click()}>
              <ImagePlus /> Приложить скриншот учебника
            </Button>
          )}
        </div>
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
          disabled={pending || !canGenerate}
          aria-busy={pending}
        >
          {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
          {pending ? "Собираю вопросы…" : "Собрать черновик вопросов"}
        </Button>
      </CardContent>
    </Card>
  );
}

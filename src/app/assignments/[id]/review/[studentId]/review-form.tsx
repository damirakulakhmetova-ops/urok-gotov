"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CircleAlert, CircleCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { markChecked, undoChecked } from "../../../actions";

export function ReviewForm({
  assignmentId,
  studentId,
  initialComment,
  alreadyChecked,
  hint,
}: {
  assignmentId: string;
  studentId: string;
  initialComment: string;
  alreadyChecked: boolean;
  hint: string;
}) {
  const router = useRouter();
  const [comment, setComment] = useState(initialComment);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const resultsHref = `/assignments/${assignmentId}`;

  function onSave() {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const res = await markChecked(assignmentId, studentId, comment).catch(() => ({ ok: false as const, error: "Нет связи с сервером." }));
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (alreadyChecked) {
        toast.success("Комментарий сохранён");
        router.refresh();
        return;
      }
      // Спека: «Проверено» с возможностью отменить в течение 5 секунд
      toast.success("Проверено", {
        duration: 5000,
        action: {
          label: "Отменить",
          onClick: async () => {
            const undo = await undoChecked(assignmentId, studentId).catch(() => ({ ok: false as const, error: "Нет связи с сервером." }));
            if (undo.ok) {
              toast("Отметка снята — снова «Сдано»");
              router.refresh();
            } else {
              toast.error(undo.error);
            }
          },
        },
      });
      router.push(resultsHref);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Комментарий ученику</CardTitle>
        <CardDescription>{hint}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Label htmlFor="comment" className="sr-only">Комментарий ученику</Label>
        <Textarea
          id="comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={5000}
          placeholder="Хорошо! Обрати внимание на Present Perfect с since/for…"
          className="min-h-28 bg-card"
        />
        {error && (
          <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
            <CircleAlert className="size-4 shrink-0" /> {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="h-10" onClick={onSave} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : <CircleCheck />}
            {alreadyChecked ? "Сохранить комментарий" : "Отметить «Проверено»"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

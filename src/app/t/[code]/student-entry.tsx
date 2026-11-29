"use client";

import { useState, useTransition } from "react";
import { BookOpen, CircleAlert, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { studentErrorText, type StudentAssignment } from "@/lib/student-assignment";
import { openAssignment } from "./actions";

export function StudentEntry({ code }: { code: string }) {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<StudentAssignment | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    if (phone.replace(/\D/g, "").length < 10) {
      setError("Введите номер полностью, например +7 701 123 45 67");
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const res = await openAssignment(code, phone);
        if (res.ok) setData(res.data);
        else setError(res.error);
      } catch {
        setError(studentErrorText.network);
      }
    });
  }

  if (data) {
    // Вопросы, сдача и итог — шаг 11 плана
    return (
      <Card>
        <CardHeader>
          <CardDescription>Здравствуйте, {data.student.full_name}!</CardDescription>
          <CardTitle className="text-2xl">{data.assignment.title}</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Вопросов: {data.questions.length}. Сами вопросы появятся здесь на следующем шаге.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <span className="mb-2 flex size-10 items-center justify-center rounded-[var(--radius)] bg-primary text-primary-foreground">
          <BookOpen className="size-5" />
        </span>
        <CardTitle className="text-2xl">Домашнее задание</CardTitle>
        <CardDescription>Введите номер телефона, который знает ваш преподаватель.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
          <Label htmlFor="phone">Ваш номер телефона</Label>
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setError(null);
            }}
            placeholder="+7 701 123 45 67"
            aria-invalid={!!error}
            aria-describedby={error ? "phone-error" : undefined}
            className="h-11 bg-card text-base"
          />
          {error && (
            <p id="phone-error" role="alert" className="flex items-start gap-1.5 text-sm text-destructive">
              <CircleAlert className="mt-0.5 size-4 shrink-0" /> {error}
            </p>
          )}
          <Button type="submit" className="mt-1 h-11" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? "Открываю…" : "Открыть задание"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

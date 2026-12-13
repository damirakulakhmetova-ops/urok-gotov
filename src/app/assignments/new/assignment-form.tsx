"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { CircleAlert, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/native-select";
import { validateAssignment, type AssignmentErrors, type AssignmentInput } from "@/lib/assignment-input";
import { createAssignment } from "../actions";
import { QuestionsEditor, type DraftQuestion } from "./questions-editor";
import { AiDraft } from "./ai-draft";

export type FormLesson = { id: string; title: string; course: string; level: string };
export type FormPeriod = { id: string; title: string };
export type FormStudent = { id: string; full_name: string; period_id: string | null; phone: string | null };

type Errors = AssignmentErrors;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="flex items-center gap-1.5 text-sm text-destructive">
      <CircleAlert className="size-4 shrink-0" /> {message}
    </p>
  );
}

export function AssignmentForm({
  lessons,
  periods,
  students,
  defaultDueOn,
  today,
  initialLessonId = "",
}: {
  lessons: FormLesson[];
  periods: FormPeriod[];
  students: FormStudent[];
  defaultDueOn: string;
  today: string;
  initialLessonId?: string;
}) {
  const [title, setTitle] = useState("");
  const [lessonId, setLessonId] = useState(initialLessonId);
  const [materialUrl, setMaterialUrl] = useState("");
  const [dueOn, setDueOn] = useState(defaultDueOn);
  const [periodId, setPeriodId] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [questions, setQuestions] = useState<DraftQuestion[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [pending, startTransition] = useTransition();

  // Выбран поток — показываем его учеников; «вручную» — всех своих учеников
  const visibleStudents = useMemo(
    () => (periodId ? students.filter((s) => s.period_id === periodId) : students),
    [periodId, students]
  );
  const selectedWithoutPhone = students.filter((s) => selected.has(s.id) && !s.phone);

  function choosePeriod(id: string) {
    setPeriodId(id);
    // Поток выбран — по умолчанию отмечены все его ученики; можно снять отдельных
    setSelected(new Set(id ? students.filter((s) => s.period_id === id).map((s) => s.id) : []));
    setErrors((e) => ({ ...e, students: undefined }));
  }

  function toggleStudent(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setErrors((e) => ({ ...e, students: undefined }));
  }

  function toInput(): AssignmentInput {
    return {
      title: title.trim(),
      lesson_id: lessonId || null,
      material_url: materialUrl.trim() || null,
      due_on: dueOn,
      period_id: periodId || null,
      // При смене потока отметки сбрасываются (choosePeriod), так что здесь только видимые ученики
      student_ids: [...selected],
      questions: questions.map((q) =>
        q.kind === "choice"
          ? { kind: "choice", text: q.text.trim(), options: q.options.map((o) => o.trim()), correct: q.correct }
          : { kind: "text", text: q.text.trim() }
      ),
    };
  }

  function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (pending) return;
    const input = toInput();
    const e = validateAssignment(input, today);
    setErrors(e);
    setSubmitted(true);
    if (Object.keys(e).length) return;

    // Сервер проверит всё ещё раз; при успехе он сам переведёт на страницу отправки.
    // При ошибке введённое остаётся в форме — состояние не сбрасываем.
    startTransition(async () => {
      try {
        const res = await createAssignment(input);
        if (res?.errors) setErrors(res.errors);
      } catch (err) {
        // redirect() из серверного действия тоже приходит сюда как особая ошибка — её пропускаем дальше
        if (err && typeof err === "object" && "digest" in err && String(err.digest).startsWith("NEXT_REDIRECT")) throw err;
        setErrors({ form: "Нет связи с сервером. Проверьте интернет и попробуйте ещё раз." });
      }
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Задание</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Label htmlFor="title">Название</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setErrors((x) => ({ ...x, title: undefined }));
            }}
            placeholder="Present Perfect: упражнения 3–5"
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? "title-error" : undefined}
            className="h-10 bg-card"
          />
          <FieldError id="title-error" message={errors.title} />

          <Label htmlFor="lesson_id">Урок из библиотеки</Label>
          <NativeSelect id="lesson_id" value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
            <option value="">Без урока — своё задание</option>
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.course} · {l.level} · {l.title}
              </option>
            ))}
          </NativeSelect>
          {/* Отзыв 13.12: было непонятно, что даёт урок из библиотеки */}
          <p className="text-sm text-muted-foreground">
            Урок задаёт тему и материал к заданию. Вопросы для учеников соберите ниже: вручную или с помощью ИИ.
          </p>

          <Label htmlFor="material_url">Ссылка на свой материал</Label>
          <Input
            id="material_url"
            type="url"
            value={materialUrl}
            onChange={(e) => {
              setMaterialUrl(e.target.value);
              setErrors((x) => ({ ...x, material_url: undefined }));
            }}
            placeholder="https://wordwall.net/… или Google Drive"
            aria-invalid={!!errors.material_url}
            aria-describedby={errors.material_url ? "material-error" : undefined}
            className="h-10 bg-card"
          />
          <FieldError id="material-error" message={errors.material_url} />

          <Label htmlFor="due_on">Сдать до</Label>
          <Input
            id="due_on"
            type="date"
            value={dueOn}
            min={today}
            onChange={(e) => {
              setDueOn(e.target.value);
              setErrors((x) => ({ ...x, due_on: undefined }));
            }}
            aria-invalid={!!errors.due_on}
            aria-describedby={errors.due_on ? "due-error" : undefined}
            className="h-10 w-fit bg-card"
          />
          <FieldError id="due-error" message={errors.due_on} />
        </CardContent>
      </Card>

      <AiDraft
        onDraft={(drafted) => {
          // Добавляем к уже написанным вопросам, а не заменяем: ничего из сделанного руками не теряется
          setQuestions((prev) => [...prev, ...drafted.map((q) => ({ ...q, key: crypto.randomUUID() }))]);
          setErrors((x) => ({ ...x, questions: undefined }));
        }}
      />

      <QuestionsEditor
        questions={questions}
        onChange={(next) => {
          setQuestions(next);
          setErrors((x) => ({ ...x, questions: undefined }));
        }}
        // Ошибки у вопросов показываем после первой попытки «Выдать», а не пока человек печатает
        showErrors={submitted}
        listError={errors.questions}
      />

      <Card>
        <CardHeader>
          <CardTitle>Кому</CardTitle>
          <CardDescription>Выберите поток — отметятся все его ученики. Лишних можно снять.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Label htmlFor="period_id">Поток</Label>
          <NativeSelect id="period_id" value={periodId} onChange={(e) => choosePeriod(e.target.value)}>
            <option value="">Выбрать учеников вручную</option>
            {periods.map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </NativeSelect>

          {visibleStudents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {students.length === 0 ? (
                <>
                  Учеников пока нет. <Link href="/students" className="text-primary">Добавьте их в «Мои ученики»</Link>.
                </>
              ) : (
                "В этом потоке нет учеников."
              )}
            </p>
          ) : (
            <fieldset
              className="flex flex-col gap-1"
              aria-invalid={!!errors.students}
              aria-describedby={errors.students ? "students-error" : undefined}
            >
              <legend className="mb-1 text-sm text-muted-foreground">
                {periodId ? `В потоке ${visibleStudents.length}` : `Всего учеников: ${visibleStudents.length}`}
                {" · "}выбрано {selected.size}
              </legend>
              {visibleStudents.map((s) => (
                <label key={s.id} className="flex items-center gap-2 rounded-lg px-1 py-1.5 text-sm hover:bg-muted">
                  <input
                    type="checkbox"
                    checked={selected.has(s.id)}
                    onChange={() => toggleStudent(s.id)}
                    className="size-4 accent-[var(--brand-primary)]"
                  />
                  <span>{s.full_name}</span>
                  {!s.phone && <span className="text-xs text-muted-foreground">· нет телефона</span>}
                </label>
              ))}
            </fieldset>
          )}
          <FieldError id="students-error" message={errors.students} />

          {selectedWithoutPhone.length > 0 && (
            <p className="rounded-lg bg-muted px-3 py-2 text-sm">
              Без телефона ученик не сможет открыть задание:{" "}
              {selectedWithoutPhone.map((s) => s.full_name).join(", ")}. Номер добавляется в «Мои ученики».
            </p>
          )}
        </CardContent>
      </Card>

      {errors.form && (
        <p role="alert" className="flex items-center gap-1.5 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <CircleAlert className="size-4 shrink-0" /> {errors.form}
        </p>
      )}
      {submitted && Object.keys(errors).some((k) => k !== "form" && errors[k as keyof Errors]) && (
        <p role="alert" className="text-sm text-destructive">Задание не выдано: исправьте поля, отмеченные выше.</p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" className="h-10" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Send />}
          {pending ? "Сохраняю…" : "Выдать и подготовить сообщение"}
        </Button>
        <Button variant="outline" className="h-10" render={<Link href="/assignments" />} nativeButton={false}>
          Отмена
        </Button>
      </div>
    </form>
  );
}

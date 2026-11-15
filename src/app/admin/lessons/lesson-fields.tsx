import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/native-select";
import { courses, skills, type Lesson } from "@/lib/lessons";

export function LessonFields({ lesson }: { lesson?: Lesson }) {
  return (
    <>
      <Label htmlFor="title">Название</Label>
      <Input id="title" name="title" required defaultValue={lesson?.title} placeholder="Task 2: discussion essay" className="h-10 bg-card" />
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="course">Курс</Label>
          <NativeSelect id="course" name="course" defaultValue={lesson?.course ?? "IELTS"}>
            {courses.map((c) => <option key={c}>{c}</option>)}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="skill">Навык</Label>
          <NativeSelect id="skill" name="skill" defaultValue={lesson?.skill ?? "Reading"}>
            {skills.map((s) => <option key={s}>{s}</option>)}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="level">Уровень</Label>
          <Input id="level" name="level" required defaultValue={lesson?.level} placeholder="Band 6–7 / B1" className="h-10 bg-card" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="minutes">Минут</Label>
          <Input id="minutes" name="minutes" type="number" min={10} defaultValue={lesson?.minutes ?? 60} className="h-10 bg-card" />
        </div>
      </div>
      <Label htmlFor="description">Описание</Label>
      <Textarea id="description" name="description" defaultValue={lesson?.description ?? ""} className="bg-card" />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="has_homework" defaultChecked={lesson?.has_homework ?? true} className="size-4 accent-[var(--brand-primary)]" />
        Есть домашнее задание
      </label>
    </>
  );
}

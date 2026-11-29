import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/native-select";
import { deleteStudent, updateStudent } from "../actions";

export default async function EditStudentPage({ params }: PageProps<"/students/[id]">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data: s } = await supabase.from("students").select("*").eq("id", id).maybeSingle();
  if (!s) notFound();
  const { data: periods } = await supabase.from("periods").select("id, title").order("created_at", { ascending: false });

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-8">
      <Link href="/students" className="text-sm text-primary">← Ко всем ученикам</Link>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Изменить ученика</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form action={updateStudent} className="flex flex-col gap-3">
            <input type="hidden" name="id" value={s.id} />
            <Label htmlFor="full_name">Имя и фамилия</Label>
            <Input id="full_name" name="full_name" required defaultValue={s.full_name} className="h-10 bg-card" />
            <Label htmlFor="target">Цель</Label>
            <Input id="target" name="target" defaultValue={s.target ?? ""} className="h-10 bg-card" />
            <Label htmlFor="phone">Телефон</Label>
            <Input id="phone" name="phone" type="tel" defaultValue={s.phone ?? ""} placeholder="+7 701 123 45 67" className="h-10 bg-card" />
            <p className="-mt-1 text-xs text-muted-foreground">По этому номеру ученик откроет задание по ссылке.</p>
            <Label htmlFor="joined_on">В потоке с</Label>
            <Input id="joined_on" name="joined_on" type="date" defaultValue={s.joined_on ?? ""} className="h-10 bg-card" />
            <Label htmlFor="contact">Контакт</Label>
            <Input id="contact" name="contact" defaultValue={s.contact ?? ""} className="h-10 bg-card" />
            <Label htmlFor="period_id">Поток</Label>
            <NativeSelect id="period_id" name="period_id" defaultValue={s.period_id ?? ""}>
              <option value="">Без потока</option>
              {periods?.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </NativeSelect>
            <Label htmlFor="notes">Заметки</Label>
            <Textarea id="notes" name="notes" defaultValue={s.notes ?? ""} className="bg-card" />
            <Button type="submit" className="mt-2 h-10">Сохранить</Button>
          </form>
          <form action={deleteStudent}>
            <input type="hidden" name="id" value={s.id} />
            <Button type="submit" variant="destructive" className="h-10 w-full">Удалить ученика</Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";

const text = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

export async function addPeriod(formData: FormData) {
  const { supabase } = await requireUser();
  const title = text(formData, "title");
  if (!title) redirect("/students?error=period_title");
  const { error } = await supabase.from("periods").insert({
    title,
    starts_on: text(formData, "starts_on"),
    ends_on: text(formData, "ends_on"),
  });
  // Неудачное сохранение не молчит: показываем ошибку на экране (правило урока 6)
  if (error) redirect("/students?error=save");
  revalidatePath("/students");
}

export async function deletePeriod(formData: FormData) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("periods").delete().eq("id", String(formData.get("id")));
  if (error) redirect("/students?error=delete");
  revalidatePath("/students");
}

export async function addStudent(formData: FormData) {
  const { supabase } = await requireUser();
  const full_name = text(formData, "full_name");
  if (!full_name) redirect("/students?error=name");
  const joined_on = text(formData, "joined_on");
  const { error } = await supabase.from("students").insert({
    full_name,
    phone: text(formData, "phone"),
    // Пусто — база поставит сегодняшнюю дату
    ...(joined_on ? { joined_on } : {}),
    contact: text(formData, "contact"),
    target: text(formData, "target"),
    period_id: text(formData, "period_id"),
    notes: text(formData, "notes"),
  });
  // Один номер — один ученик: база не даст сохранить второй (миграция 20261201000000_once_rules)
  if (error?.code === "23505") redirect("/students?error=phone");
  if (error) redirect("/students?error=save");
  revalidatePath("/students");
}

export async function updateStudent(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id"));
  const joined_on = text(formData, "joined_on");
  const { error } = await supabase
    .from("students")
    .update({
      full_name: text(formData, "full_name") ?? "Без имени",
      phone: text(formData, "phone"),
      // Пустое поле не стирает дату: «в потоке с» обязательна
      ...(joined_on ? { joined_on } : {}),
      contact: text(formData, "contact"),
      target: text(formData, "target"),
      period_id: text(formData, "period_id"),
      notes: text(formData, "notes"),
    })
    .eq("id", id);
  if (error?.code === "23505") redirect(`/students/${id}?error=phone`);
  if (error) redirect(`/students/${id}?error=save`);
  revalidatePath("/students");
  redirect("/students");
}

export async function deleteStudent(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id"));
  const { error } = await supabase.from("students").delete().eq("id", id);
  if (error) redirect(`/students/${id}?error=delete`);
  revalidatePath("/students");
  redirect("/students");
}

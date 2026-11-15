"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

// Каждое действие сначала проверяет роль на сервере (requireAdmin),
// а база дополнительно проверяет её политиками RLS через is_admin().

function lessonFromForm(f: FormData) {
  const s = (k: string) => String(f.get(k) ?? "").trim();
  return {
    title: s("title"),
    course: s("course"),
    level: s("level"),
    skill: s("skill"),
    minutes: Number(s("minutes")) || 60,
    description: s("description") || null,
    has_homework: f.get("has_homework") === "on",
  };
}

export async function addLesson(formData: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("lessons").insert(lessonFromForm(formData));
  revalidatePath("/admin/lessons");
  revalidatePath("/");
}

export async function updateLesson(formData: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("lessons").update(lessonFromForm(formData)).eq("id", String(formData.get("id")));
  revalidatePath("/admin/lessons");
  revalidatePath("/");
  redirect("/admin/lessons");
}

export async function deleteLesson(formData: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("lessons").delete().eq("id", String(formData.get("id")));
  revalidatePath("/admin/lessons");
  revalidatePath("/");
  redirect("/admin/lessons");
}

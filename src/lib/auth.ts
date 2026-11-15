import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: "user" | "admin";
};

// Текущий пользователь и его профиль (роль читается из базы на сервере)
export async function getSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null };
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role")
    .eq("id", user.id)
    .single<Profile>();
  return { supabase, user, profile };
}

export async function requireUser() {
  const session = await getSession();
  if (!session.user) redirect("/login");
  return session;
}

// Проверка роли на сервере: не-админа не пускаем, даже если он знает адрес страницы
export async function requireAdmin() {
  const session = await requireUser();
  if (session.profile?.role !== "admin") redirect("/?error=not-admin");
  return session;
}

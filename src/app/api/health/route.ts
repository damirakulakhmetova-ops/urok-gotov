import { createClient } from "@supabase/supabase-js";

// /api/health — «жив ли сервис». Открывается без входа, ничего личного не отдаёт.
// 200 = сайт и база отвечают; 503 = база не отвечает (смотри docs/status-message.md).
export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  let db: "ok" | "down" | "not_configured" = "not_configured";
  if (url && key) {
    try {
      // Каталог уроков открыт всем (RLS «lessons: read all»); считаем строки, сами данные не тянем
      const supabase = createClient(url, key, { auth: { persistSession: false } });
      const { error } = await supabase.from("lessons").select("id", { count: "exact", head: true });
      db = error ? "down" : "ok";
    } catch {
      db = "down";
    }
  }

  const ok = db === "ok";
  return Response.json(
    {
      status: ok ? "ok" : "degraded",
      service: "urok-gotov",
      checks: { app: "ok", database: db },
      version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
      time: new Date().toISOString(),
      ms: Date.now() - started,
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}

import Link from "next/link";
import { BookOpen, LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getSession } from "@/lib/auth";

export async function SiteHeader() {
  const { user, profile } = await getSession();
  const isAdmin = profile?.role === "admin";

  return (
    <header className="border-b bg-card/60 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="flex size-9 items-center justify-center rounded-[var(--radius)] bg-primary text-primary-foreground">
            <BookOpen className="size-5" />
          </span>
          Урок готов
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          {user ? (
            <>
              <Button variant="ghost" size="sm" render={<Link href="/assignments" />} nativeButton={false}>
                Задания
              </Button>
              <Button variant="ghost" size="sm" render={<Link href="/students" />} nativeButton={false}>
                Мои ученики
              </Button>
              {isAdmin && (
                <Button variant="ghost" size="sm" render={<Link href="/admin/lessons" />} nativeButton={false}>
                  <ShieldCheck /> Уроки
                </Button>
              )}
              <span className="hidden items-center gap-2 text-sm text-muted-foreground md:flex">
                {user.email}
                <Badge variant={isAdmin ? "default" : "secondary"}>{isAdmin ? "админ" : "пользователь"}</Badge>
              </span>
              <form action="/auth/signout" method="post">
                <Button variant="outline" size="sm" type="submit" aria-label="Выйти">
                  <LogOut />
                </Button>
              </form>
            </>
          ) : (
            <Button size="sm" render={<Link href="/login" />} nativeButton={false}>
              Войти
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}

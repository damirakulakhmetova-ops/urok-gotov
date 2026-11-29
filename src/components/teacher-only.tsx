"use client";

import { usePathname } from "next/navigation";

// Страница ученика /t/<код> — без шапки преподавателя (ни «Войти», ни меню):
// ученик не входит в сервис, ему нужно только задание.
export function TeacherOnly({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/t/")) return null;
  return <>{children}</>;
}

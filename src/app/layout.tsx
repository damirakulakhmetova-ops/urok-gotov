import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { TeacherOnly } from "@/components/teacher-only";
import { Toaster } from "@/components/ui/sonner";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "Урок готов — библиотека готовых уроков английского",
  description:
    "Готовые уроки IELTS и General English для преподавателей: выберите урок и назначьте ученикам за минуту.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={`${manrope.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <TeacherOnly>
          <SiteHeader />
        </TeacherOnly>
        {children}
        <footer className="border-t py-6 text-center text-sm text-muted-foreground">
          Урок готов · учебный проект курса FullStack AI Development
        </footer>
        {/* Всплывающие сообщения вроде «Проверено · Отменить» — переживают переход между страницами */}
        <Toaster position="bottom-center" />

      </body>
    </html>
  );
}

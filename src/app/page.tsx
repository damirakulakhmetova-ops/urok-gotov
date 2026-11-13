import { Button } from "@/components/ui/button";
import { LessonLibrary, LibraryIcon } from "@/components/lesson-library";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b bg-card/60 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2 font-semibold">
            <span className="flex size-9 items-center justify-center rounded-[var(--radius)] bg-primary text-primary-foreground">
              <LibraryIcon />
            </span>
            Урок готов
          </div>
          <nav className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
              Мои ученики
            </Button>
            <Button size="sm">Войти</Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 md:py-12">
        <div className="flex max-w-2xl flex-col gap-3">
          <p className="text-sm font-medium text-primary">
            Для преподавателей английского и IELTS
          </p>
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
            Готовые уроки — назначьте ученикам за минуту
          </h1>
          <p className="text-muted-foreground md:text-lg">
            Не тратьте вечера на подготовку: план урока, материалы и домашнее
            задание уже собраны. Выберите урок и отправьте его своей группе.
          </p>
        </div>

        <LessonLibrary />
      </main>

      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        Урок готов · учебный проект курса FullStack AI Development
      </footer>
    </div>
  );
}

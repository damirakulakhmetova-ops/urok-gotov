"use client";

import { useMemo, useState } from "react";
import { BookOpen, Clock, Search, Send, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { skills, type Course, type Lesson } from "@/lib/lessons";

const courses: ("Все курсы" | Course)[] = ["Все курсы", "IELTS", "General English"];

export function LessonLibrary({ lessons }: { lessons: Lesson[] }) {
  const [query, setQuery] = useState("");
  const [skill, setSkill] = useState<string>("all");
  const [course, setCourse] = useState<(typeof courses)[number]>("Все курсы");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lessons.filter(
      (l) =>
        (skill === "all" || l.skill === skill) &&
        (course === "Все курсы" || l.course === course) &&
        (!q ||
          l.title.toLowerCase().includes(q) ||
          (l.description ?? "").toLowerCase().includes(q))
    );
  }, [lessons, query, skill, course]);

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Найти урок: эссе, графики, conditionals…"
            className="h-10 pl-9 bg-card"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {courses.map((c) => (
            <Button
              key={c}
              size="sm"
              variant={course === c ? "default" : "outline"}
              onClick={() => setCourse(c)}
            >
              {c}
            </Button>
          ))}
        </div>
      </div>

      <Tabs value={skill} onValueChange={(v) => setSkill(String(v))}>
        <TabsList className="h-auto w-full flex-wrap justify-start md:w-fit">
          <TabsTrigger value="all">Все навыки</TabsTrigger>
          {skills.map((s) => (
            <TabsTrigger key={s} value={s}>
              {s}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <p className="text-sm text-muted-foreground">
        Найдено уроков: {filtered.length}
      </p>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            По этим фильтрам уроков пока нет. Попробуйте другой навык или курс.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((l) => (
            <Card key={l.id} className="flex flex-col">
              <CardHeader>
                <div className="mb-1 flex flex-wrap gap-1.5">
                  <Badge>{l.course}</Badge>
                  <Badge variant="secondary">{l.level}</Badge>
                  <Badge variant="outline">{l.skill}</Badge>
                </div>
                <CardTitle className="text-base leading-snug">{l.title}</CardTitle>
                <CardDescription>{l.description}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto flex gap-4 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-4" /> {l.minutes} мин
                </span>
                {l.has_homework && (
                  <span className="inline-flex items-center gap-1">
                    <Home className="size-4" /> Есть домашка
                  </span>
                )}
              </CardContent>
              <CardFooter className="gap-2">
                {/* Отзыв 13.12: кнопка предпросмотра ничего не делала — убрана; «Задать» ведёт в создание задания с этим уроком */}
                <Button className="flex-1" render={<Link href={`/assignments/new?lesson=${l.id}`} />} nativeButton={false}>
                  <Send /> Задать ученикам по этому уроку
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

export function LibraryIcon() {
  return <BookOpen className="size-5" />;
}

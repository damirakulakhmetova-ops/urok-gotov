"use client";

import { useEffect, useTransition } from "react";
import { CloudOff, Loader2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

// Общий экран ошибки для error.tsx: «Не удалось загрузить» + «Повторить» (спека, раздел 6).
// retry() в Next.js 16 заново запрашивает данные страницы, а не просто перерисовывает её.
export function ErrorState({ error, retry, what }: { error: unknown; retry: () => void; what: string }) {
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    console.error(error);
  }, [error]);

  const offline = typeof navigator !== "undefined" && !navigator.onLine;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-10">
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center" role="alert">
          <CloudOff className="size-10 text-muted-foreground" />
          <p className="text-lg font-medium">Не удалось загрузить {what}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {offline ? "Похоже, пропал интернет. Подключитесь и нажмите «Повторить»." : "Попробуйте ещё раз через несколько секунд."}
          </p>
          <Button className="mt-2 h-10" disabled={pending} onClick={() => startTransition(() => retry())}>
            {pending ? <Loader2 className="animate-spin" /> : <RotateCw />} Повторить
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

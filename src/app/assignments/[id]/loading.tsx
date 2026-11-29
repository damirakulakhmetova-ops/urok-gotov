import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

// Результаты, отправка и проверка задания — скелетон списка учеников
export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8" aria-busy="true" aria-label="Загрузка">
      <Skeleton className="h-4 w-32" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-5 w-40" />
      </div>
      <Card className="py-0">
        <ul className="divide-y">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="flex items-center gap-3 px-4 py-4">
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
              <Skeleton className="h-8 w-24" />
            </li>
          ))}
        </ul>
      </Card>
    </main>
  );
}

"use client"; // Границы ошибок в Next.js — только клиентские компоненты

import { ErrorState } from "@/components/error-state";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorState error={error} retry={retry} what="учеников" />;
}

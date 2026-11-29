"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Check, Copy, ListChecks, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function SendMessage({ initialMessage, resultsHref }: { initialMessage: string; resultsHref: string }) {
  // Текст можно поправить перед отправкой — например, добавить «Удачи!»
  const [message, setMessage] = useState(initialMessage);
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied("ok");
    } catch {
      // Буфер обмена бывает недоступен (старый браузер, нет разрешения) — выделяем текст, чтобы скопировать вручную
      textRef.current?.select();
      setCopied("fail");
    }
    setTimeout(() => setCopied(null), 3000);
  }

  // wa.me без номера: WhatsApp сам предложит выбрать чат или группу
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(message)}`;

  return (
    <div className="flex flex-col gap-3">
      <Label htmlFor="message">Сообщение для учеников</Label>
      <Textarea
        id="message"
        ref={textRef}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={7}
        className="min-h-44 bg-card font-mono text-sm"
      />
      <p className="text-xs text-muted-foreground">
        Отправьте его в чат группы одним сообщением. Ученик откроет ссылку и введёт номер телефона, записанный у вас.
      </p>

      <div className="flex flex-wrap gap-2">
        <Button
          className="h-10"
          render={<a href={whatsappHref} target="_blank" rel="noopener noreferrer" />}
          nativeButton={false}
        >
          <MessageCircle /> Открыть WhatsApp с этим сообщением
        </Button>
        <Button type="button" variant="outline" className="h-10" onClick={copy}>
          {copied === "ok" ? <Check /> : <Copy />}
          {copied === "ok" ? "Скопировано" : "Скопировать"}
        </Button>
        <Button variant="ghost" className="h-10" render={<Link href={resultsHref} />} nativeButton={false}>
          <ListChecks /> К результатам
        </Button>
      </div>

      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {copied === "fail" && "Не получилось скопировать автоматически — текст выделен, нажмите Ctrl+C (⌘C на Mac)."}
      </p>
    </div>
  );
}

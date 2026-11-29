"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";

// «Наговорить»: распознавание речи встроено в браузер (Web Speech API), отдельный сервис не нужен.
// Есть в Chrome, Edge и Safari (в том числе на iPhone); в Firefox нет — там кнопку не показываем.
// Важно: Chrome отправляет звук на распознавание в Google; мы звук не храним и не получаем.

// В стандартных типах TypeScript этого API нет — описываем только то, чем пользуемся
type RecognitionResultList = ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: RecognitionResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;

// Конструктор читаем в момент нажатия, а не при загрузке модуля
function recognitionCtor(): RecognitionCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const ERRORS: Record<string, string> = {
  "not-allowed": "Браузер не дал доступ к микрофону. Разрешите его в настройках сайта и попробуйте ещё раз.",
  "service-not-allowed": "Браузер не дал доступ к микрофону. Разрешите его в настройках сайта и попробуйте ещё раз.",
  "audio-capture": "Микрофон не найден.",
  "no-speech": "Ничего не услышала. Нажмите «Наговорить» и говорите сразу.",
  network: "Для распознавания речи нужен интернет.",
};

export function DictateButton({
  disabled,
  onText,
  onError,
}: {
  disabled?: boolean;
  // Каждая распознанная фраза — по мере того, как браузер её «дослушал»
  onText: (phrase: string) => void;
  onError: (message: string) => void;
}) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<Recognition | null>(null);

  // Проверяем поддержку только в браузере: на сервере window нет, и разметка должна совпасть
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- определяем возможности браузера один раз после монтирования
    setSupported(!!recognitionCtor());
    return () => recRef.current?.stop();
  }, []);

  if (!supported) return null;

  function start() {
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "ru-RU"; // описание обычно по-русски; английские термины браузер тоже узнаёт
    rec.continuous = true;
    rec.interimResults = false; // в поле — только окончательные фразы, без «прыгающего» текста
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal && r[0].transcript.trim()) onText(r[0].transcript.trim());
      }
    };
    rec.onerror = (e) => {
      if (e.error !== "aborted") onError(ERRORS[e.error] ?? "Не получилось распознать речь. Попробуйте ещё раз или напишите текстом.");
    };
    rec.onend = () => {
      setListening(false);
      recRef.current = null;
    };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      onError("Не получилось включить микрофон. Попробуйте ещё раз.");
    }
  }

  return (
    <Button
      type="button"
      variant={listening ? "default" : "ghost"}
      className="w-fit"
      disabled={disabled && !listening}
      aria-pressed={listening}
      onClick={() => (listening ? recRef.current?.stop() : start())}
    >
      {listening ? <Square className="animate-pulse" /> : <Mic />}
      {listening ? "Слушаю… нажмите, чтобы закончить" : "Наговорить"}
    </Button>
  );
}

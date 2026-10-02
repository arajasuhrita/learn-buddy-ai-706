import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Volume2, Square, Feather, Lightbulb, Globe2, PencilLine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { followUp } from "@/lib/edumate.functions";
import { friendlyError, SPEECH_LOCALE } from "@/lib/edumate";
import { Spinner } from "./ui";

export function Markdown({ children }: { children: string }) {
  return (
    <div className="edumate-prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}

function plainText(md: string) {
  return md.replace(/[#*_`>|-]/g, " ").replace(/\s+/g, " ").trim();
}

export function useSpeaker() {
  const [speaking, setSpeaking] = useState(false);
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => () => { if (supported) window.speechSynthesis.cancel(); }, [supported]);

  const speak = (text: string, language: string) => {
    if (!supported) {
      toast.error("Voice playback isn't supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(plainText(text));
    const locale = SPEECH_LOCALE[language] ?? "en-IN";
    utterance.lang = locale;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith(locale.slice(0, 2)));
    if (voice) utterance.voice = voice;
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };
  const stop = () => { if (supported) window.speechSynthesis.cancel(); setSpeaking(false); };
  return { speak, stop, speaking };
}

const FOLLOW_UPS = [
  { mode: "simpler", label: "Explain simpler", icon: Feather },
  { mode: "example", label: "Give me an example", icon: Lightbulb },
  { mode: "realworld", label: "Real-world use", icon: Globe2 },
  { mode: "practice", label: "Practice question", icon: PencilLine },
] as const;

export function AnswerCard({ answer, subject, question, language }: {
  answer: string;
  subject: string;
  question: string;
  language: string;
}) {
  const { speak, stop, speaking } = useSpeaker();
  const ask = useServerFn(followUp);
  const [extra, setExtra] = useState<{ label: string; text: string }[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const runFollowUp = async (mode: string, label: string) => {
    setBusy(mode);
    try {
      const { answer: text } = await ask({ data: { subject, question, answer, mode } });
      setExtra((prev) => [...prev, { label, text }]);
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setBusy(null);
    }
  };

  return (
    <article className="rounded-2xl border bg-card p-5 shadow-card sm:p-7" aria-live="polite">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-primary">Let's understand this step by step.</p>
        <Button variant="outline" size="sm" onClick={() => (speaking ? stop() : speak(answer, language))}>
          {speaking ? <Square /> : <Volume2 />} {speaking ? "Stop" : "Listen"}
        </Button>
      </div>
      <Markdown>{answer}</Markdown>

      {extra.map((item, i) => (
        <div key={i} className="mt-6 border-t pt-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{item.label}</p>
          <Markdown>{item.text}</Markdown>
        </div>
      ))}

      <div className="mt-6 flex flex-wrap gap-2 border-t pt-5">
        {FOLLOW_UPS.map(({ mode, label, icon: Icon }) => (
          <Button key={mode} variant="secondary" size="sm" disabled={!!busy} onClick={() => runFollowUp(mode, label)}>
            {busy === mode ? <Spinner /> : <Icon />} {label}
          </Button>
        ))}
      </div>
    </article>
  );
}

export function ThinkingCard() {
  return (
    <div className="rounded-2xl border bg-card p-6 shadow-card" role="status">
      <div className="flex items-center gap-3 text-primary">
        <Spinner />
        <span className="font-medium">EduMate is thinking…</span>
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-3 w-full animate-pulse rounded bg-muted" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}

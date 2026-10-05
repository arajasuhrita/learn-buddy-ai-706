import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mic, Square, Send } from "lucide-react";
import { toast } from "sonner";
import { askTutor } from "@/lib/edumate.functions";
import { friendlyError, SPEECH_LOCALE } from "@/lib/edumate";
import { LearnControls } from "@/components/edumate/LearnControls";
import { AnswerCard, ThinkingCard, useSpeaker } from "@/components/edumate/AnswerCard";
import { PageHeader, Panel, Spinner } from "@/components/edumate/ui";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCelebrate, useLearnSettings } from "@/hooks/use-learning";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/voice")({
  head: () => ({ meta: [{ title: "Voice Learning — EduMate AI" }] }),
  component: VoiceLearning,
});

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function getRecognition(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function VoiceLearning() {
  const [settings, setSettings] = useLearnSettings();
  const [supported, setSupported] = useState(true);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ answer: string; question: string; subject: string; language: string } | null>(null);
  const recRef = useRef<Recognition | null>(null);
  const ask = useServerFn(askTutor);
  const celebrate = useCelebrate();
  const { speak } = useSpeaker();

  useEffect(() => { setSupported(!!getRecognition()); }, []);

  const start = () => {
    const Ctor = getRecognition();
    if (!Ctor) { setSupported(false); return; }
    const rec = new Ctor();
    rec.lang = SPEECH_LOCALE[settings.language] ?? "en-IN";
    rec.interimResults = true;
    rec.continuous = true;
    rec.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i]![0]!.transcript;
      setTranscript(text);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") toast.error("Microphone access was blocked. Allow it in your browser settings, or type your question below.");
      else if (e.error === "no-speech") toast.error("We didn't hear anything. Please try again a little louder.");
      else if (e.error === "audio-capture") toast.error("No microphone was found. You can type your question below.");
      else if (e.error === "network") toast.error("Voice needs an internet connection. You can type your question below.");
      setRecording(false);
    };
    rec.onend = () => setRecording(false);
    recRef.current = rec;
    setTranscript("");
    try {
      rec.start();
      setRecording(true);
    } catch {
      toast.error("Couldn't start the microphone. Please try again.");
    }
  };

  const stop = () => { recRef.current?.stop(); setRecording(false); };

  const send = async () => {
    if (transcript.trim().length < 3) { toast.error("We didn't catch a question yet."); return; }
    stop();
    setLoading(true);
    setResult(null);
    try {
      const res = await ask({ data: { ...settings, question: transcript, inputType: "voice" } });
      setResult({ answer: res.answer, question: transcript, subject: settings.subject, language: settings.language });
      celebrate(res.xpEarned, res.newBadges);
      speak(res.answer, settings.language);
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader icon={Mic} title="Voice Learning" subtitle="Speak your question and listen to the answer." />
      <Panel>
        <div className="space-y-6">
          <LearnControls value={settings} onChange={setSettings} />
          {supported ? (
            <div className="flex flex-col items-center gap-4 py-4">
              <button
                onClick={recording ? stop : start}
                aria-label={recording ? "Stop recording" : "Start recording"}
                className={cn(
                  "grid size-24 place-items-center rounded-full text-primary-foreground shadow-lift transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring",
                  recording ? "animate-pulse bg-destructive" : "gradient-hero hover:scale-105",
                )}
              >
                {recording ? <Square className="size-9" /> : <Mic className="size-10" />}
              </button>
              <p className="text-sm text-muted-foreground">{recording ? "Listening… tap to stop" : "Tap to record"}</p>
            </div>
          ) : (
            <p className="rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground">
              Voice input isn't available in this browser. Type your question below instead — you can still listen to the answer.
            </p>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="transcript">{supported ? "Recognised question (you can edit it)" : "Your question"}</Label>
            <Textarea id="transcript" value={transcript} onChange={(e) => setTranscript(e.target.value)} rows={3} className="rounded-xl text-base" />
          </div>
          <Button onClick={send} disabled={loading} className="h-12 rounded-xl px-6 text-base">
            {loading ? <Spinner /> : <Send />} Send
          </Button>
        </div>
      </Panel>
      <div className="mt-6">
        {loading && <ThinkingCard />}
        {result && <AnswerCard {...result} />}
      </div>
    </div>
  );
}

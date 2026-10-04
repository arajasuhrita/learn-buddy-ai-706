import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Bot, Send } from "lucide-react";
import { toast } from "sonner";
import { askTutor } from "@/lib/edumate.functions";
import { friendlyError } from "@/lib/edumate";
import { LearnControls } from "@/components/edumate/LearnControls";
import { AnswerCard, ThinkingCard } from "@/components/edumate/AnswerCard";
import { PageHeader, Panel, Spinner } from "@/components/edumate/ui";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCelebrate, useLearnSettings } from "@/hooks/use-learning";

export const Route = createFileRoute("/_authenticated/tutor")({
  head: () => ({ meta: [{ title: "AI Tutor — EduMate AI" }] }),
  component: Tutor,
});

function Tutor() {
  const [settings, setSettings] = useLearnSettings();
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ answer: string; question: string; subject: string; language: string } | null>(null);
  const ask = useServerFn(askTutor);
  const celebrate = useCelebrate();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (question.trim().length < 3) { toast.error("Please type a question first."); return; }
    setLoading(true);
    setResult(null);
    try {
      const res = await ask({ data: { ...settings, question } });
      setResult({ answer: res.answer, question, subject: settings.subject, language: settings.language });
      celebrate(res.xpEarned, res.newBadges);
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader icon={Bot} title="AI Tutor" subtitle="Ask anything. Learn everything." />
      <Panel>
        <form onSubmit={onSubmit} className="space-y-4">
          <LearnControls value={settings} onChange={setSettings} />
          <div className="space-y-1.5">
            <Label htmlFor="question">Your question</Label>
            <Textarea
              id="question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. Why does ice float on water?"
              rows={4}
              className="rounded-xl text-base"
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) onSubmit(e); }}
            />
          </div>
          <Button type="submit" disabled={loading} className="h-12 rounded-xl px-6 text-base">
            {loading ? <Spinner /> : <Send />} Ask EduMate
          </Button>
        </form>
      </Panel>
      <div className="mt-6">
        {loading && <ThinkingCard />}
        {result && <AnswerCard {...result} />}
      </div>
    </div>
  );
}

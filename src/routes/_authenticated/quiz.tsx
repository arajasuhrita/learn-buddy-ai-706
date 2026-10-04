import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ClipboardList, CheckCircle2, XCircle, Sparkles, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { generateQuiz, submitQuiz } from "@/lib/edumate.functions";
import { friendlyError, type GradedQuiz } from "@/lib/edumate";
import { LearnControls } from "@/components/edumate/LearnControls";
import { PageHeader, Panel, Spinner } from "@/components/edumate/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCelebrate, useLearnSettings } from "@/hooks/use-learning";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/quiz")({
  head: () => ({ meta: [{ title: "Quiz — EduMate AI" }] }),
  component: QuizPage,
});

type Quiz = { token: string; questions: { question: string; options: string[] }[] };

function QuizPage() {
  const [settings, setSettings] = useLearnSettings();
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState("5");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [graded, setGraded] = useState<GradedQuiz | null>(null);
  const [busy, setBusy] = useState<"gen" | "submit" | null>(null);
  const gen = useServerFn(generateQuiz);
  const submit = useServerFn(submitQuiz);
  const celebrate = useCelebrate();

  const onGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (topic.trim().length < 2) { toast.error("Please enter a topic for your quiz."); return; }
    setBusy("gen");
    setGraded(null);
    try {
      const res = await gen({ data: { ...settings, topic, count: Number(count) } });
      setQuiz(res);
      setAnswers(res.questions.map(() => null));
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setBusy(null);
    }
  };

  const onSubmit = async () => {
    if (!quiz) return;
    if (answers.some((a) => a === null) && !confirm("Some questions are unanswered. Submit anyway?")) return;
    setBusy("submit");
    try {
      const res = await submit({ data: { token: quiz.token, answers } });
      setGraded(res);
      celebrate(res.xpEarned, res.newBadges);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setBusy(null);
    }
  };

  const reset = () => { setQuiz(null); setGraded(null); setAnswers([]); };

  return (
    <div>
      <PageHeader icon={ClipboardList} title="AI Quiz" subtitle="Ready for your next challenge?" />

      {!quiz && (
        <Panel>
          <form onSubmit={onGenerate} className="space-y-4">
            <LearnControls value={settings} onChange={setSettings} />
            <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
              <div className="space-y-1.5">
                <Label htmlFor="topic">Topic</Label>
                <Input id="topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Fractions, Newton's laws, Acids and bases" className="h-11 rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="count">Questions</Label>
                <Select value={count} onValueChange={setCount}>
                  <SelectTrigger id="count" className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{["3", "5", "8", "10"].map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <Button type="submit" disabled={busy === "gen"} className="h-12 rounded-xl px-6 text-base">
              {busy === "gen" ? <Spinner /> : <Sparkles />} {busy === "gen" ? "Creating your quiz…" : "Generate Quiz"}
            </Button>
          </form>
        </Panel>
      )}

      {graded && (
        <Panel className="mb-6 gradient-soft">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Your score</p>
              <p className="font-display text-4xl font-semibold">{graded.score} / {graded.total} <span className="text-2xl text-primary">({Math.round(graded.percentage)}%)</span></p>
              <p className="mt-1 text-sm">{graded.total - graded.score} incorrect · <span className="font-semibold text-primary">+{graded.xpEarned} XP</span></p>
            </div>
            <Button onClick={reset} variant="outline"><RotateCcw /> New quiz</Button>
          </div>
        </Panel>
      )}

      {quiz && (
        <ol className="space-y-4">
          {quiz.questions.map((q, qi) => {
            const res = graded?.results[qi];
            return (
              <li key={qi}>
                <Panel>
                  <p className="font-semibold"><span className="text-primary">Q{qi + 1}.</span> {q.question}</p>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={`Question ${qi + 1}`}>
                    {q.options.map((opt, oi) => {
                      const selected = answers[qi] === oi;
                      const isCorrect = res && res.correctIndex === oi;
                      const isWrong = res && selected && !res.correct;
                      return (
                        <button
                          key={oi}
                          role="radio"
                          aria-checked={selected}
                          disabled={!!graded}
                          onClick={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                          className={cn(
                            "flex items-center gap-2 rounded-xl border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            !graded && (selected ? "border-primary bg-accent font-medium" : "hover:bg-muted"),
                            isCorrect && "border-success bg-success/10 font-medium",
                            isWrong && "border-destructive bg-destructive/10",
                          )}
                        >
                          {isCorrect && <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="Correct" />}
                          {isWrong && <XCircle className="size-4 shrink-0 text-destructive" aria-label="Your answer" />}
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {res && (
                    <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-sm"><span className="font-semibold">{res.correct ? "Correct! " : "Explanation: "}</span>{res.explanation}</p>
                  )}
                </Panel>
              </li>
            );
          })}
          {!graded && (
            <div className="flex gap-3">
              <Button onClick={onSubmit} disabled={busy === "submit"} className="h-12 rounded-xl px-6 text-base">
                {busy === "submit" && <Spinner />} Submit Quiz
              </Button>
              <Button variant="ghost" onClick={reset}>Cancel</Button>
            </div>
          )}
        </ol>
      )}
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { BookOpen } from "lucide-react";
import { historyQuery, type HistoryRow } from "@/hooks/use-profile";
import { Markdown } from "@/components/edumate/AnswerCard";
import { EmptyState, PageHeader, Panel } from "@/components/edumate/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INPUT_TYPES, SUBJECTS } from "@/lib/edumate";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({ meta: [{ title: "Learning History — EduMate AI" }] }),
  component: History,
});

function History() {
  const { data: history = [], isLoading } = useQuery(historyQuery);
  const [subject, setSubject] = useState("all");
  const [type, setType] = useState("all");
  const [date, setDate] = useState("");
  const [open, setOpen] = useState<HistoryRow | null>(null);

  const filtered = useMemo(() => history.filter((h) =>
    (subject === "all" || h.subject === subject) &&
    (type === "all" || h.input_type === type) &&
    (!date || h.created_at.slice(0, 10) === date),
  ), [history, subject, type, date]);

  return (
    <div>
      <PageHeader icon={BookOpen} title="Learning History" subtitle="Every question you've asked, saved for you." />
      <Panel className="mb-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="f-subject">Subject</Label>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger id="f-subject" className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">All subjects</SelectItem>{SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="f-type">Input type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id="f-type" className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">All types</SelectItem>{INPUT_TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="f-date">Date</Label>
            <Input id="f-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-11 rounded-xl" />
          </div>
        </div>
      </Panel>

      {!isLoading && filtered.length === 0 ? (
        <EmptyState icon={BookOpen} title={history.length ? "Nothing matches these filters" : "No learning history yet"} action={!history.length && <Button asChild><Link to="/tutor">Ask EduMate</Link></Button>} />
      ) : (
        <ul className="space-y-3">
          {filtered.map((h) => (
            <li key={h.id}>
              <button onClick={() => setOpen(h)} className="w-full rounded-2xl border bg-card p-4 text-left shadow-card transition-shadow hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded-full bg-accent px-2 py-0.5 font-medium text-accent-foreground">{h.subject}</span>
                  <span className="capitalize">{h.input_type}</span>·
                  <span>{new Date(h.created_at).toLocaleString()}</span>
                </div>
                <p className="mt-2 font-semibold">{h.question}</p>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{h.answer.replace(/[#*_`]/g, "")}</p>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="pr-6">{open?.question}</DialogTitle>
            <DialogDescription>{open?.subject} · {open && new Date(open.created_at).toLocaleString()}</DialogDescription>
          </DialogHeader>
          {open && <Markdown>{open.answer}</Markdown>}
        </DialogContent>
      </Dialog>
    </div>
  );
}

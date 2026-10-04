import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, BookOpen, ClipboardList, Star, Percent } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { badgesQuery, historyQuery, quizzesQuery, useProfile } from "@/hooks/use-profile";
import { BadgeIcon, EmptyState, PageHeader, Panel, StatCard } from "@/components/edumate/ui";
import { Button } from "@/components/ui/button";
import { SUBJECTS } from "@/lib/edumate";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/progress")({
  head: () => ({ meta: [{ title: "Progress — EduMate AI" }] }),
  component: Progress,
});

function Progress() {
  const { data: profile } = useProfile();
  const { data: history = [] } = useQuery(historyQuery);
  const { data: quizzes = [] } = useQuery(quizzesQuery);
  const { data: badges = [] } = useQuery(badgesQuery);

  const avg = quizzes.length ? Math.round(quizzes.reduce((s, q) => s + q.percentage, 0) / quizzes.length) : 0;
  const subjectData = SUBJECTS.map((subject) => ({
    subject,
    questions: history.filter((h) => h.subject === subject).length,
    quizzes: quizzes.filter((q) => q.subject === subject).length,
  }));
  const quizData = quizzes.map((q, i) => ({ name: `#${i + 1}`, score: Math.round(q.percentage), topic: q.topic }));
  const empty = history.length === 0 && quizzes.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader icon={BarChart3} title="Your Progress" subtitle="Keep learning. You're making progress!" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Questions" value={profile?.total_questions ?? 0} icon={BookOpen} />
        <StatCard label="Quizzes" value={profile?.total_quizzes ?? 0} icon={ClipboardList} />
        <StatCard label="Total XP" value={profile?.xp ?? 0} icon={Star} />
        <StatCard label="Avg quiz score" value={`${avg}%`} icon={Percent} />
      </div>

      {empty ? (
        <EmptyState icon={BarChart3} title="Start learning to see your progress here." action={<Button asChild><Link to="/tutor">Ask your first question</Link></Button>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel>
            <h2 className="mb-4 text-lg font-semibold">Subject-wise activity</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="questions" name="Questions" fill="var(--color-chart-1)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="quizzes" name="Quizzes" fill="var(--color-chart-3)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
          <Panel>
            <h2 className="mb-4 text-lg font-semibold">Quiz performance over time</h2>
            {quizData.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">Take a quiz to see your scores here.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={quizData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => `${v}%`} labelFormatter={(_, p) => p?.[0]?.payload?.topic ?? ""} />
                    <Line type="monotone" dataKey="score" stroke="var(--color-chart-1)" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Panel>
        </div>
      )}

      <Panel>
        <h2 className="mb-4 text-lg font-semibold">Badges</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {badges.map((b) => (
            <div key={b.id} className={cn("rounded-2xl border p-4", b.earned_at ? "bg-card shadow-card" : "bg-muted/50 opacity-60")}>
              <span className={cn("grid size-11 place-items-center rounded-xl", b.earned_at ? "gradient-hero text-primary-foreground" : "bg-muted text-muted-foreground")}>
                <BadgeIcon name={b.icon} className="size-5" />
              </span>
              <p className="mt-3 font-semibold">{b.name}</p>
              <p className="text-xs text-muted-foreground">{b.description}</p>
              <p className="mt-2 text-xs font-medium text-primary">{b.earned_at ? `Earned ${new Date(b.earned_at).toLocaleDateString()}` : "Locked"}</p>
            </div>
          ))}
        </div>
      </Panel>

      {quizzes.length > 0 && (
        <Panel>
          <h2 className="mb-4 text-lg font-semibold">Recent quizzes</h2>
          <ul className="divide-y">
            {[...quizzes].reverse().slice(0, 8).map((q) => (
              <li key={q.id} className="flex items-center justify-between py-3 text-sm">
                <span><span className="font-medium">{q.topic}</span> <span className="text-muted-foreground">· {q.subject}</span></span>
                <span className="font-semibold">{q.score}/{q.total_questions} ({Math.round(q.percentage)}%)</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

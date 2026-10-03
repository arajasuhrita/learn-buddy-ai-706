import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Brain, ClipboardList, Star, Trophy, Bot, Camera, BarChart3, Target, ArrowRight } from "lucide-react";
import { badgesQuery, historyQuery, quizzesQuery, useProfile } from "@/hooks/use-profile";
import { EmptyState, Panel, StatCard } from "@/components/edumate/ui";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — EduMate AI" }] }),
  component: Dashboard,
});

const ACTIONS = [
  { to: "/tutor", label: "Ask AI Tutor", icon: Bot },
  { to: "/image", label: "Upload Question", icon: Camera },
  { to: "/quiz", label: "Start Quiz", icon: ClipboardList },
  { to: "/progress", label: "View Progress", icon: BarChart3 },
  { to: "/recommendations", label: "Get Recommendations", icon: Target },
] as const;

function Dashboard() {
  const { data: profile, isLoading } = useProfile();
  const { data: history = [] } = useQuery(historyQuery);
  const { data: quizzes = [] } = useQuery(quizzesQuery);
  const { data: badges = [] } = useQuery(badgesQuery);

  const earned = badges.filter((b) => b.earned_at).length;
  const topics = new Set(history.map((h) => `${h.subject}:${h.question.slice(0, 40)}`)).size + new Set(quizzes.map((q) => q.topic)).size;
  const weakest = [...quizzes].sort((a, b) => a.percentage - b.percentage)[0];
  const last = history[0];

  if (isLoading) return <div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-32" /><Skeleton className="h-32" /><Skeleton className="h-32" /></div>;

  return (
    <div className="space-y-8">
      <section className="rounded-3xl gradient-hero p-6 text-primary-foreground shadow-lift sm:p-8">
        <h1 className="text-3xl font-semibold sm:text-4xl">Welcome back, {profile?.full_name?.split(" ")[0] || "learner"} 👋</h1>
        <p className="mt-2 opacity-90">
          {profile?.grade} · {profile?.preferred_language} · {profile?.learning_speed} pace
        </p>
        <p className="mt-4 text-sm opacity-90">Keep learning. You're making progress!</p>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Questions Asked" value={profile?.total_questions ?? 0} icon={BookOpen} />
        <StatCard label="Topics Learned" value={topics} icon={Brain} />
        <StatCard label="Quizzes Done" value={profile?.total_quizzes ?? 0} icon={ClipboardList} />
        <StatCard label="XP" value={profile?.xp ?? 0} icon={Star} />
        <StatCard label="Badges" value={`${earned}/${badges.length}`} icon={Trophy} />
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Quick actions</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {ACTIONS.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="group flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground group-hover:bg-primary group-hover:text-primary-foreground"><Icon className="size-5" aria-hidden /></span>
              <span className="text-sm font-semibold">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel>
          <h2 className="mb-4 text-xl font-semibold">Recent learning</h2>
          {history.length === 0 ? (
            <EmptyState icon={BookOpen} title="No questions yet" text="Ask your first question to start your learning journey." action={<Button asChild><Link to="/tutor">Ask EduMate</Link></Button>} />
          ) : (
            <ul className="divide-y">
              {history.slice(0, 5).map((h) => (
                <li key={h.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{h.question}</p>
                    <p className="text-xs text-muted-foreground">{h.subject} · {h.input_type} · {new Date(h.created_at).toLocaleDateString()}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="gradient-soft">
          <h2 className="text-xl font-semibold">Continue learning</h2>
          {last ? (
            <p className="mt-3 text-sm text-muted-foreground">Last time you explored <span className="font-semibold text-foreground">{last.subject}</span>: “{last.question.slice(0, 90)}”</p>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">Ready for your next challenge?</p>
          )}
          {weakest && weakest.percentage < 80 && (
            <p className="mt-3 text-sm">Recommended next topic: <span className="font-semibold text-primary">{weakest.topic}</span> ({weakest.subject}) — let's push that {Math.round(weakest.percentage)}% higher.</p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild><Link to="/tutor">Continue <ArrowRight /></Link></Button>
            <Button asChild variant="outline"><Link to="/recommendations">What next?</Link></Button>
          </div>
        </Panel>
      </div>
    </div>
  );
}

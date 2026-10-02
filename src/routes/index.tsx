import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bot, Camera, Mic, Languages, LineChart, ClipboardList, Trophy, Target, MessageCircleQuestion, Brain, PencilRuler, TrendingUp, ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/edumate/ui";
import hero from "@/assets/hero-students.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EduMate AI — Learn Smarter with Your AI Tutor" },
      { name: "description", content: "A personalised AI learning companion for school students in Maths, Physics and Chemistry. Ask, upload, speak, quiz and grow." },
      { property: "og:title", content: "EduMate AI — Learn Smarter" },
      { property: "og:description", content: "Personalised AI tutor for Classes 1-12 in English, Telugu and Hindi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: Bot, title: "AI Tutor", text: "Step-by-step explanations matched to your class." },
  { icon: Camera, title: "Learn from Images", text: "Snap a textbook page or handwritten sum." },
  { icon: Mic, title: "Voice Learning", text: "Speak your question, listen to the answer." },
  { icon: Languages, title: "Multilingual", text: "Learn in English, Telugu or Hindi." },
  { icon: LineChart, title: "Personal Progress", text: "See how you grow in every subject." },
  { icon: ClipboardList, title: "AI Quizzes", text: "Fresh practice quizzes on any topic." },
  { icon: Trophy, title: "Rewards & Badges", text: "Earn XP and unlock achievements." },
  { icon: Target, title: "Smart Recommendations", text: "Know exactly what to learn next." },
];

const STEPS = [
  { icon: MessageCircleQuestion, title: "Ask", text: "Type, speak or snap any question." },
  { icon: Brain, title: "Understand", text: "Get a friendly, step-by-step explanation." },
  { icon: PencilRuler, title: "Practice", text: "Test yourself with AI quizzes." },
  { icon: TrendingUp, title: "Improve", text: "Track progress and level up." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost"><Link to="/auth" search={{ mode: "login" }}>Login</Link></Button>
          <Button asChild className="hidden sm:inline-flex"><Link to="/auth" search={{ mode: "register" }}>Create Account</Link></Button>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 lg:grid-cols-2 lg:pt-12">
        <div>
          <span className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground">
            Maths · Physics · Chemistry · Classes 1–12
          </span>
          <h1 className="mt-5 text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
            Learn Smarter with <span className="text-gradient">EduMate AI</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">
            Your personalized AI-powered learning companion for school.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-12 rounded-xl px-6 text-base">
              <Link to="/auth" search={{ mode: "register" }}>Start Learning <ArrowRight /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 rounded-xl px-6 text-base">
              <Link to="/auth" search={{ mode: "login" }}>Login</Link>
            </Button>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">Ask anything. Learn everything.</p>
        </div>
        <div className="relative">
          <div className="absolute -inset-4 -z-10 rounded-[2rem] gradient-soft" aria-hidden />
          <img
            src={hero}
            width={1280}
            height={1024}
            alt="Two students learning together with a friendly AI tutor on a tablet"
            className="w-full rounded-3xl shadow-lift"
          />
        </div>
      </section>

      <section className="gradient-soft py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-center text-3xl font-semibold sm:text-4xl">Ask. Understand. Practice. Improve.</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-muted-foreground">
            A learning loop that adapts to your class, your pace and your language.
          </p>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="rounded-2xl bg-card p-6 shadow-card">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl gradient-hero text-primary-foreground">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="text-sm font-semibold text-muted-foreground">Step {i + 1}</span>
                </div>
                <h3 className="mt-4 text-xl font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-3xl font-semibold sm:text-4xl">Everything you need to learn</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="group rounded-2xl border bg-card p-6 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift">
              <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl gradient-hero p-8 text-primary-foreground sm:flex-row sm:items-center sm:p-12">
          <div>
            <h2 className="text-3xl font-semibold">Ready for your next challenge?</h2>
            <p className="mt-2 opacity-90">Create a free account and start learning in a minute.</p>
          </div>
          <Button asChild size="lg" variant="secondary" className="h-12 rounded-xl px-6 text-base">
            <Link to="/auth" search={{ mode: "register" }}>Create Account</Link>
          </Button>
        </div>
      </section>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        EduMate AI · Ask. Understand. Practice. Improve.
      </footer>
    </div>
  );
}

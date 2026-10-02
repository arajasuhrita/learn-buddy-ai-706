import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo, Spinner } from "@/components/edumate/ui";
import { MESSAGES } from "@/lib/edumate";

const searchSchema = z.object({ mode: z.enum(["login", "register"]).catch("login") });

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Sign in — EduMate AI" },
      { name: "description", content: "Log in or create your EduMate AI student account." },
      { property: "og:title", content: "Sign in — EduMate AI" },
      { property: "og:description", content: "Log in or create your EduMate AI student account." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isRegister = mode === "register";

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/dashboard" });
    });
  }, [navigate]);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    if (isRegister) {
      const fullName = String(form.get("full_name") ?? "").trim();
      const confirm = String(form.get("confirm") ?? "");
      if (fullName.length < 2) return setError("Please enter your full name.");
      if (password.length < 8) return setError("Password must be at least 8 characters.");
      if (password !== confirm) return setError("Passwords do not match.");
      setLoading(true);
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/dashboard` },
      });
      setLoading(false);
      if (signUpError) return setError(signUpError.message);
      if (!data.session) {
        toast.success("Account created! Check your email to confirm, then log in.");
        return navigate({ to: "/auth", search: { mode: "login" } });
      }
      toast.success("Welcome to EduMate!");
      return navigate({ to: "/onboarding" });
    }

    setLoading(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (signInError) return setError(/fetch/i.test(signInError.message) ? MESSAGES.network : MESSAGES.auth);
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between gradient-hero p-12 text-primary-foreground lg:flex">
        <Link to="/" className="font-display text-2xl font-semibold">EduMate AI</Link>
        <div>
          <h2 className="text-4xl font-semibold leading-tight">Ask. Understand.<br />Practice. Improve.</h2>
          <p className="mt-4 max-w-sm opacity-90">Keep learning. You're making progress!</p>
        </div>
        <p className="text-sm opacity-80">Maths · Physics · Chemistry</p>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <Link to="/" className="lg:hidden"><Logo /></Link>
          <h1 className="mt-6 text-3xl font-semibold">{isRegister ? "Create your account" : "Welcome back"}</h1>
          <p className="mt-2 text-muted-foreground">
            {isRegister ? "Start your personal learning journey." : "Log in to continue learning."}
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
            {isRegister && (
              <div className="space-y-1.5">
                <Label htmlFor="full_name">Full name</Label>
                <Input id="full_name" name="full_name" autoComplete="name" required className="h-11 rounded-xl" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required className="h-11 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} required className="h-11 rounded-xl" />
            </div>
            {isRegister && (
              <div className="space-y-1.5">
                <Label htmlFor="confirm">Confirm password</Label>
                <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required className="h-11 rounded-xl" />
              </div>
            )}
            {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={loading} className="h-12 w-full rounded-xl text-base">
              {loading && <Spinner />} {isRegister ? "Create Account" : "Login"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {isRegister ? "Already have an account? " : "New to EduMate? "}
            <Link
              to="/auth"
              search={{ mode: isRegister ? "login" : "register" }}
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              {isRegister ? "Log in" : "Create an account"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

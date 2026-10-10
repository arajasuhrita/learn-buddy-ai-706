import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/edumate/PasswordInput";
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
  const [duplicate, setDuplicate] = useState(false);
  const [checkEmail, setCheckEmail] = useState<string | null>(null);
  const isRegister = mode === "register";

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/dashboard" });
    });
  }, [navigate]);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setDuplicate(false);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    if (isRegister) {
      const fullName = String(form.get("full_name") ?? "").trim();
      const confirm = String(form.get("confirm") ?? "");
      if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Please enter a valid email address.");
      if (fullName.length < 2) return setError("Please enter your full name.");
      if (password.length < 8) return setError("Password must be at least 8 characters.");
      if (password !== confirm) return setError("Passwords do not match.");
      setLoading(true);
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/auth?mode=login` },
      });
      setLoading(false);
      if (signUpError) {
        if (/already|registered|exists/i.test(signUpError.message)) return setDuplicate(true);
        if (/fetch|network/i.test(signUpError.message)) return setError(MESSAGES.network);
        if (/weak|pwned|leaked|known/i.test(signUpError.message)) return setError("This password is too easy to guess. Please choose a stronger one.");
        if (signUpError.status === 429) return setError("Too many attempts. Please wait a few minutes and try again.");
        return setError("We couldn't create your account. Please try again.");
      }
      // With email confirmation on, an existing email returns a user with no identities.
      if (data.user && (data.user.identities?.length ?? 0) === 0) return setDuplicate(true);
      if (!data.session) return setCheckEmail(email);
      toast.success("Welcome to EduMate!");
      return navigate({ to: "/onboarding" });
    }

    setLoading(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (signInError) {
      if (/fetch|network/i.test(signInError.message)) return setError(MESSAGES.network);
      if (/not confirmed/i.test(signInError.message)) return setError("Please confirm your email first. Check your inbox for the link.");
      return setError(MESSAGES.auth);
    }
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
              <PasswordInput id="password" name="password" autoComplete={isRegister ? "new-password" : "current-password"} required className="h-11 rounded-xl" />
              {isRegister ? (
                <p className="text-xs text-muted-foreground">At least 8 characters.</p>
              ) : (
                <div className="text-right">
                  <Link to="/forgot-password" className="text-sm font-medium text-primary underline-offset-4 hover:underline">Forgot Password?</Link>
                </div>
              )}
            </div>
            {isRegister && (
              <div className="space-y-1.5">
                <Label htmlFor="confirm">Confirm password</Label>
                <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required className="h-11 rounded-xl" />
              </div>
            )}
            {duplicate && (
              <div role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                An account with this email may already exist. Please log in or use Forgot Password.
                <div className="mt-2 flex gap-4 font-semibold">
                  <Link to="/auth" search={{ mode: "login" }} className="underline underline-offset-4">Log in</Link>
                  <Link to="/forgot-password" className="underline underline-offset-4">Forgot Password</Link>
                </div>
              </div>
            )}
            {checkEmail && (
              <p role="status" className="rounded-xl bg-accent px-3 py-2 text-sm text-accent-foreground">
                Account created! We sent a confirmation link to {checkEmail}. Open it to activate your account, then log in.
              </p>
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

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Logo, Spinner } from "@/components/edumate/ui";
import { PasswordInput } from "@/components/edumate/PasswordInput";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Set a new password — EduMate AI" },
      { name: "description", content: "Choose a new password for your EduMate AI account." },
      { property: "og:title", content: "Set a new password — EduMate AI" },
      { property: "og:description", content: "Choose a new password for your EduMate AI account." },
    ],
  }),
  component: ResetPassword,
});

type Stage = "checking" | "ready" | "invalid" | "done";

function ResetPassword() {
  const [stage, setStage] = useState<Stage>("checking");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search.slice(1));
    if (params.get("error") || params.get("error_code")) {
      setStage("invalid");
      return;
    }
    let settled = false;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (session && params.get("type") === "recovery")) {
        settled = true;
        setStage("ready");
      }
    });
    const code = params.get("code");
    (async () => {
      if (code) {
        const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
        if (exErr) { settled = true; setStage("invalid"); return; }
        settled = true; setStage("ready"); return;
      }
      // Give the client a moment to read the recovery token from the link.
      await new Promise((r) => setTimeout(r, 1500));
      if (settled) return;
      const { data: s } = await supabase.auth.getSession();
      setStage(s.session && params.get("type") === "recovery" ? "ready" : "invalid");
    })();
    return () => data.subscription.unsubscribe();
  }, []);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");
    setLoading(true);
    const { error: upErr } = await supabase.auth.updateUser({ password });
    if (upErr) {
      setLoading(false);
      if (/weak|pwned|leaked|known/i.test(upErr.message)) return setError("This password is too easy to guess. Please choose a stronger one.");
      if (/same/i.test(upErr.message)) return setError("Please choose a password different from your old one.");
      if (/session|expired|jwt/i.test(upErr.message)) { setStage("invalid"); return; }
      return setError("We couldn't update your password. Please try again.");
    }
    await supabase.auth.signOut();
    setLoading(false);
    setStage("done");
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <Link to="/"><Logo /></Link>
        <h1 className="mt-6 text-3xl font-semibold">Set a new password</h1>

        {stage === "checking" && <p className="mt-6 flex items-center gap-2 text-muted-foreground"><Spinner /> Checking your reset link…</p>}

        {stage === "invalid" && (
          <div className="mt-6 space-y-4">
            <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-destructive">
              This reset link is invalid, has expired or was already used. Please request a new one.
            </p>
            <Button asChild className="h-12 w-full rounded-xl text-base"><Link to="/forgot-password">Request a new link</Link></Button>
            <Button asChild variant="outline" className="h-12 w-full rounded-xl text-base"><Link to="/auth" search={{ mode: "login" }}>Back to login</Link></Button>
          </div>
        )}

        {stage === "done" && (
          <div className="mt-6 space-y-4">
            <p role="status" className="flex gap-3 rounded-xl bg-accent px-4 py-3 text-accent-foreground">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden /> Your password has been changed. Please log in with your new password.
            </p>
            <Button asChild className="h-12 w-full rounded-xl text-base"><Link to="/auth" search={{ mode: "login" }}>Go to login</Link></Button>
          </div>
        )}

        {stage === "ready" && (
          <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="password">New password</Label>
              <PasswordInput id="password" name="password" autoComplete="new-password" required className="h-11 rounded-xl" />
              <p className="text-xs text-muted-foreground">At least 8 characters.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm">Confirm new password</Label>
              <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required className="h-11 rounded-xl" />
            </div>
            {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={loading} className="h-12 w-full rounded-xl text-base">
              {loading && <Spinner />} Update password
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

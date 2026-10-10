import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo, Spinner } from "@/components/edumate/ui";
import { MESSAGES } from "@/lib/edumate";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot password — EduMate AI" },
      { name: "description", content: "Get a secure link to reset your EduMate AI password." },
      { property: "og:title", content: "Forgot password — EduMate AI" },
      { property: "og:description", content: "Get a secure link to reset your EduMate AI password." },
    ],
  }),
  component: ForgotPassword,
});

const emailSchema = z.string().trim().email().max(255);

function ForgotPassword() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    const parsed = emailSchema.safeParse(new FormData(e.currentTarget).get("email"));
    if (!parsed.success) return setError("Please enter a valid email address.");
    setLoading(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (resetError) {
      if (/fetch|network/i.test(resetError.message)) return setError(MESSAGES.network);
      if (resetError.status === 429) return setError("Too many requests. Please wait a few minutes and try again.");
      // Other errors are hidden so we never reveal whether an account exists.
    }
    setSent(true);
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <Link to="/"><Logo /></Link>
        <h1 className="mt-6 text-3xl font-semibold">Forgot your password?</h1>
        {sent ? (
          <div className="mt-6 space-y-4">
            <p role="status" className="flex gap-3 rounded-xl bg-accent px-4 py-3 text-accent-foreground">
              <MailCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
              If an account exists for this email, you will receive password reset instructions.
            </p>
            <Button asChild className="h-12 w-full rounded-xl text-base">
              <Link to="/auth" search={{ mode: "login" }}>Back to login</Link>
            </Button>
          </div>
        ) : (
          <>
            <p className="mt-2 text-muted-foreground">Enter your registered email and we'll send you a reset link.</p>
            <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" autoComplete="email" required className="h-11 rounded-xl" />
              </div>
              {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={loading} className="h-12 w-full rounded-xl text-base">
                {loading && <Spinner />} Send reset link
              </Button>
            </form>
            <p className="mt-6 text-center text-sm text-muted-foreground">
              Remembered it?{" "}
              <Link to="/auth" search={{ mode: "login" }} className="font-semibold text-primary underline-offset-4 hover:underline">Log in</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

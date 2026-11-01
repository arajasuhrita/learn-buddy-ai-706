import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Settings, LogOut, KeyRound, User, Type } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Panel } from "@/components/edumate/ui";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/edumate/PasswordInput";
import { useSignOut } from "@/components/edumate/AppShell";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — EduMate AI" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const signOut = useSignOut();
  const [large, setLarge] = useState(false);

  useEffect(() => {
    setLarge(localStorage.getItem("edumate-large-text") === "1");
  }, []);
  useEffect(() => {
    document.documentElement.style.fontSize = large ? "18px" : "";
    localStorage.setItem("edumate-large-text", large ? "1" : "0");
  }, [large]);

  const resetPassword = async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user?.email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(data.user.email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) toast.error("We couldn't send the email. Please try again later.");
    else toast.success("Password reset email sent.");
  };

  const [changing, setChanging] = useState(false);

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const current = String(form.get("current-password") ?? "");
    const next = String(form.get("new-password") ?? "");
    const confirm = String(form.get("confirm-new-password") ?? "");

    if (next.length < 8) { toast.error("New password must be at least 8 characters."); return; }
    if (next !== confirm) { toast.error("New passwords do not match."); return; }
    if (next === current) { toast.error("New password must be different from your current password."); return; }

    setChanging(true);
    try {
      const { data } = await supabase.auth.getUser();
      const email = data.user?.email;
      if (!email) throw new Error("no-email");

      // Verify the current password by re-authenticating before updating.
      const { error: verifyError } = await supabase.auth.signInWithPassword({ email, password: current });
      if (verifyError) {
        toast.error("Your current password is incorrect.");
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({ password: next });
      if (updateError) {
        if (/weak|pwned|leaked|known|easy/i.test(updateError.message)) {
          toast.error("This password is too easy to guess. Please choose a stronger one.");
        } else {
          toast.error("We couldn't change your password. Please try again.");
        }
        return;
      }
      event.currentTarget.reset();
      toast.success("Your password has been changed.");
    } finally {
      setChanging(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <PageHeader icon={Settings} title="Settings" />
      <Panel>
        <h2 className="flex items-center gap-2 text-lg font-semibold"><User className="size-5" /> Profile & language</h2>
        <p className="mt-1 text-sm text-muted-foreground">Change your name, class, language and learning speed.</p>
        <Button asChild variant="outline" className="mt-4"><Link to="/profile">Edit profile</Link></Button>
      </Panel>
      <Panel>
        <h2 className="flex items-center gap-2 text-lg font-semibold"><Type className="size-5" /> Accessibility</h2>
        <div className="mt-4 flex items-center justify-between">
          <Label htmlFor="large-text">Larger text</Label>
          <Switch id="large-text" checked={large} onCheckedChange={setLarge} />
        </div>
      </Panel>
      <Panel>
        <h2 className="flex items-center gap-2 text-lg font-semibold"><KeyRound className="size-5" /> Account security</h2>
        <p className="mt-1 text-sm text-muted-foreground">Change your password directly, or use a reset email if you've forgotten it.</p>
        <form onSubmit={changePassword} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="current-password">Current password</Label>
            <PasswordInput id="current-password" name="current-password" autoComplete="current-password" required className="h-11 rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-password">New password</Label>
            <PasswordInput id="new-password" name="new-password" autoComplete="new-password" required className="h-11 rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm-new-password">Confirm new password</Label>
            <PasswordInput id="confirm-new-password" name="confirm-new-password" autoComplete="new-password" required className="h-11 rounded-xl" />
          </div>
          <Button type="submit" disabled={changing}>{changing ? "Changing…" : "Change Password"}</Button>
        </form>
        <div className="mt-6 border-t pt-4">
          <p className="text-sm text-muted-foreground">Forgot your current password? We'll email you a secure reset link instead.</p>
          <Button variant="outline" className="mt-3" onClick={resetPassword}>Send password reset email</Button>
        </div>
      </Panel>
      <Button variant="destructive" onClick={signOut}><LogOut /> Log out</Button>
    </div>
  );
}

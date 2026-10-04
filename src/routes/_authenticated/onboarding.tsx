import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Logo, Spinner } from "@/components/edumate/ui";
import { GRADES, LANGUAGES, LEARNING_SPEEDS } from "@/lib/edumate";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({ meta: [{ title: "Set up your profile — EduMate AI" }] }),
  component: Onboarding,
});

export function ProfileForm({ submitLabel, onSaved }: { submitLabel: string; onSaved: () => void }) {
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("Class 8");
  const [language, setLanguage] = useState("English");
  const [speed, setSpeed] = useState("Medium");
  const [school, setSchool] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setName(profile.full_name ?? "");
    setGrade(profile.grade ?? "Class 8");
    setLanguage(profile.preferred_language);
    setSpeed(profile.learning_speed);
    setSchool(profile.school_name ?? "");
  }, [profile]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (name.trim().length < 2) { toast.error("Please enter your name."); return; }
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: name.trim(),
        grade,
        preferred_language: language,
        learning_speed: speed,
        school_name: school.trim() || null,
        onboarded: true,
      })
      .eq("id", profile.id);
    setSaving(false);
    if (error) { toast.error("We couldn't save your profile. Please try again."); return; }
    await queryClient.invalidateQueries({ queryKey: ["profile"] });
    toast.success("Profile saved!");
    onSaved();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="name">Name</Label>
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="h-11 rounded-xl" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="grade">Class / Grade</Label>
          <Select value={grade} onValueChange={setGrade}>
            <SelectTrigger id="grade" className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent>{GRADES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lang">Preferred language</Label>
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger id="lang" className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Learning speed</legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup">
          {LEARNING_SPEEDS.map((s) => (
            <button
              type="button"
              key={s}
              role="radio"
              aria-checked={speed === s}
              onClick={() => setSpeed(s)}
              className={cn(
                "h-11 rounded-xl border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                speed === s ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-accent",
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="space-y-1.5">
        <Label htmlFor="school">School name <span className="text-muted-foreground">(optional)</span></Label>
        <Input id="school" value={school} onChange={(e) => setSchool(e.target.value)} className="h-11 rounded-xl" />
      </div>
      <Button type="submit" disabled={saving || !profile} className="h-12 w-full rounded-xl text-base">
        {saving && <Spinner />} {submitLabel}
      </Button>
    </form>
  );
}

function Onboarding() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen gradient-soft px-5 py-10">
      <div className="mx-auto max-w-xl">
        <Logo />
        <div className="mt-8 rounded-3xl bg-card p-6 shadow-lift sm:p-8">
          <h1 className="text-3xl font-semibold">Tell us about you 👋</h1>
          <p className="mt-2 text-muted-foreground">EduMate uses this to explain things at just the right level.</p>
          <div className="mt-6">
            <ProfileForm submitLabel="Start learning" onSaved={() => navigate({ to: "/dashboard" })} />
          </div>
        </div>
      </div>
    </div>
  );
}

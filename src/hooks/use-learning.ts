import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useProfile } from "./use-profile";
import type { LearnSettings } from "@/components/edumate/LearnControls";

/** Learning settings defaulted from the student's saved profile. */
export function useLearnSettings(): [LearnSettings, (v: LearnSettings) => void] {
  const { data: profile } = useProfile();
  const [settings, setSettings] = useState<LearnSettings>({
    subject: "Mathematics",
    grade: "Class 8",
    language: "English",
  });
  useEffect(() => {
    if (profile) {
      setSettings((s) => ({
        ...s,
        grade: profile.grade ?? s.grade,
        language: profile.preferred_language ?? s.language,
      }));
    }
  }, [profile]);
  return [settings, setSettings];
}

/** Refresh stats after an activity and celebrate XP/badges. */
export function useCelebrate() {
  const queryClient = useQueryClient();
  return (xp: number, badges: string[]) => {
    queryClient.invalidateQueries();
    if (xp > 0) toast.success(`Great work! +${xp} XP`);
    for (const badge of badges) toast.success(`New badge unlocked: ${badge} 🏆`);
  };
}

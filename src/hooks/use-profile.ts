import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Profile = {
  id: string;
  full_name: string;
  grade: string | null;
  preferred_language: string;
  learning_speed: string;
  school_name: string | null;
  onboarded: boolean;
  xp: number;
  total_questions: number;
  total_quizzes: number;
  created_at: string;
};

async function currentUserId() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Not signed in");
  return data.user.id;
}

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async (): Promise<Profile> => {
    const id = await currentUserId();
    const { data, error } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    if (data) return data as Profile;
    // Safety net: create the profile if the sign-up trigger hasn't yet.
    const { data: created, error: insertError } = await supabase
      .from("profiles")
      .insert({ id })
      .select("*")
      .single();
    if (insertError) throw insertError;
    return created as Profile;
  },
});

export function useProfile() {
  return useQuery(profileQuery);
}

export type HistoryRow = {
  id: string;
  subject: string;
  question: string;
  answer: string;
  input_type: string;
  language: string;
  created_at: string;
};

export const historyQuery = queryOptions({
  queryKey: ["history"],
  queryFn: async (): Promise<HistoryRow[]> => {
    const id = await currentUserId();
    const { data, error } = await supabase
      .from("learning_history")
      .select("*")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;
    return data as HistoryRow[];
  },
});

export type QuizRow = {
  id: string;
  subject: string;
  topic: string;
  score: number;
  total_questions: number;
  percentage: number;
  xp_earned: number;
  created_at: string;
};

export const quizzesQuery = queryOptions({
  queryKey: ["quizzes"],
  queryFn: async (): Promise<QuizRow[]> => {
    const id = await currentUserId();
    const { data, error } = await supabase
      .from("quiz_results")
      .select("*")
      .eq("user_id", id)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return (data ?? []).map((q) => ({ ...q, percentage: Number(q.percentage) })) as QuizRow[];
  },
});

export type BadgeView = {
  id: string;
  name: string;
  description: string;
  icon: string;
  earned_at: string | null;
};

export const badgesQuery = queryOptions({
  queryKey: ["badges"],
  queryFn: async (): Promise<BadgeView[]> => {
    const id = await currentUserId();
    const [{ data: all }, { data: mine }] = await Promise.all([
      supabase.from("badges").select("*").order("xp_requirement"),
      supabase.from("user_badges").select("badge_id, earned_at").eq("user_id", id),
    ]);
    const earned = new Map((mine ?? []).map((b) => [b.badge_id, b.earned_at]));
    return (all ?? []).map((b) => ({
      id: b.id,
      name: b.name,
      description: b.description,
      icon: b.icon,
      earned_at: earned.get(b.id) ?? null,
    }));
  },
});

export const ACTIVITY_KEYS = [["profile"], ["history"], ["quizzes"], ["badges"]] as const;

/** Server-only XP + badge engine. Runs with the signed-in user's own access. */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Client = SupabaseClient<Database>;

export const XP = {
  question: 5,
  image: 7,
  voice: 6,
  quizBase: 10,
  quizPerCorrect: 2,
  quizHighScoreBonus: 10,
};

/**
 * Recomputes the student's totals from their own rows, awards XP and grants any
 * newly earned badges. Returns the names of badges earned by this activity.
 */
export async function applyProgress(
  supabase: Client,
  userId: string,
  gainedXp: number,
): Promise<string[]> {
  const [{ data: history }, { data: quizzes }, { data: profile }] = await Promise.all([
    supabase.from("learning_history").select("subject").eq("user_id", userId),
    supabase.from("quiz_results").select("percentage").eq("user_id", userId),
    supabase.from("profiles").select("xp").eq("id", userId).maybeSingle(),
  ]);

  const questionCount = history?.length ?? 0;
  const quizCount = quizzes?.length ?? 0;
  const subjects = new Set((history ?? []).map((row) => row.subject));
  const bestQuiz = (quizzes ?? []).reduce((max, row) => Math.max(max, Number(row.percentage)), 0);
  const newXp = (profile?.xp ?? 0) + gainedXp;

  await supabase
    .from("profiles")
    .update({
      xp: newXp,
      total_questions: questionCount,
      total_quizzes: quizCount,
    })
    .eq("id", userId);

  const earnedCodes: string[] = [];
  if (questionCount >= 1) earnedCodes.push("first_question");
  if (questionCount >= 10) earnedCodes.push("curious_learner");
  if (quizCount >= 1) earnedCodes.push("quiz_starter");
  if (bestQuiz >= 80) earnedCodes.push("quiz_master");
  if (subjects.size >= 3) earnedCodes.push("subject_explorer");
  if (questionCount + quizCount >= 20) earnedCodes.push("consistent_learner");
  if (newXp >= 200) earnedCodes.push("learning_champion");

  if (earnedCodes.length === 0) return [];

  const { data: badgeRows } = await supabase
    .from("badges")
    .select("id, code, name")
    .in("code", earnedCodes);
  const { data: owned } = await supabase
    .from("user_badges")
    .select("badge_id")
    .eq("user_id", userId);

  const ownedIds = new Set((owned ?? []).map((row) => row.badge_id));
  const toInsert = (badgeRows ?? []).filter((badge) => !ownedIds.has(badge.id));
  if (toInsert.length === 0) return [];

  const { error } = await supabase
    .from("user_badges")
    .upsert(
      toInsert.map((badge) => ({ user_id: userId, badge_id: badge.id })),
      { onConflict: "user_id,badge_id", ignoreDuplicates: true },
    );
  if (error) {
    console.error("badge insert failed", error.message);
    return [];
  }
  return toInsert.map((badge) => badge.name);
}

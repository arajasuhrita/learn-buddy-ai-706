/** Secure server functions. All AI calls and scoring happen here, never in the browser. */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { GradedQuiz, QuizQuestion, TutorResult } from "./edumate";

type TutorInput = {
  subject: string;
  question: string;
  language?: string;
  grade?: string;
  inputType?: "text" | "voice";
};

function clean(value: unknown, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}

async function loadStudent(supabase: any, userId: string) {
  const { data } = await supabase
    .from("profiles")
    .select("full_name, grade, preferred_language, learning_speed")
    .eq("id", userId)
    .maybeSingle();
  return {
    fullName: data?.full_name ?? "",
    grade: data?.grade ?? "Class 8",
    learningSpeed: data?.learning_speed ?? "Medium",
    language: data?.preferred_language ?? "English",
  };
}

export const askTutor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: TutorInput) => {
    const question = clean(input.question, 2000);
    if (question.length < 3) throw new Error("Please type a question first.");
    return {
      subject: clean(input.subject, 40) || "Mathematics",
      question,
      language: clean(input.language, 20),
      grade: clean(input.grade, 20),
      inputType: input.inputType === "voice" ? ("voice" as const) : ("text" as const),
    };
  })
  .handler(async ({ data, context }): Promise<TutorResult> => {
    const { groqChat } = await import("./groq.server");
    const { tutorSystemPrompt, historyContext } = await import("./prompts.server");
    const { applyProgress, XP } = await import("./gamification.server");
    const { supabase, userId } = context;

    const student = await loadStudent(supabase, userId);
    if (data.language) student.language = data.language;
    if (data.grade) student.grade = data.grade;

    const { data: recent } = await supabase
      .from("learning_history")
      .select("subject, question")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5);

    const answer = await groqChat({
      messages: [
        {
          role: "system",
          content: tutorSystemPrompt(student, data.subject) + historyContext(recent ?? []),
        },
        { role: "user", content: data.question },
      ],
    });

    const { error } = await supabase.from("learning_history").insert({
      user_id: userId,
      subject: data.subject,
      question: data.question,
      answer,
      input_type: data.inputType,
      language: student.language,
    });
    if (error) console.error("history insert failed", error.message);

    const gained = data.inputType === "voice" ? XP.voice : XP.question;
    const newBadges = await applyProgress(supabase, userId, gained);
    return { answer, xpEarned: gained, newBadges };
  });

export const analyzeLearningImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { subject: string; question?: string; image: string; language?: string; grade?: string }) => {
    const image = String(input.image ?? "");
    if (!image.startsWith("data:image/")) throw new Error("Please upload a clearer image.");
    if (image.length > 5_500_000) throw new Error("Please upload a smaller image.");
    return {
      subject: clean(input.subject, 40) || "Mathematics",
      question: clean(input.question, 1000),
      image,
      language: clean(input.language, 20),
      grade: clean(input.grade, 20),
    };
  })
  .handler(async ({ data, context }): Promise<TutorResult> => {
    const { groqChat, models, parseJsonReply, stripThinking, tidyMath } = await import("./groq.server");
    const { visionSystemPrompt, TRANSCRIBE_PROMPT } = await import("./prompts.server");
    const { applyProgress, XP } = await import("./gamification.server");
    const { supabase, userId } = context;

    const student = await loadStudent(supabase, userId);
    if (data.language) student.language = data.language;
    if (data.grade) student.grade = data.grade;

    const asked = data.question || "Please explain what is in this image and help me solve it.";

    // Step 1: exact transcription only. The typed/spoken question never overrides it.
    const raw = await groqChat({
      model: models().vision,
      temperature: 0,
      json: true,
      messages: [
        { role: "system", content: TRANSCRIBE_PROMPT },
        {
          role: "user",
          content: [
            { type: "text", text: "Transcribe the problem in this image exactly. JSON only." },
            { type: "image_url", image_url: { url: data.image } },
          ],
        },
      ],
    });
    const ocr = parseJsonReply<{ problem?: string; unclear?: string }>(stripThinking(raw));
    const problem = String(ocr.problem ?? "").trim();
    const unclear = String(ocr.unclear ?? "").trim();
    if (!problem) throw new Error("Please upload a clearer image.");

    // Step 2: solve the detected problem exactly as transcribed.
    const solution = tidyMath(stripThinking(
      await groqChat({
        messages: [
          { role: "system", content: visionSystemPrompt(student, data.subject) },
          {
            role: "user",
            content: `The problem detected in the student's image is EXACTLY:\n${problem}\n\n${
              unclear ? `Unclear parts reported by the reader: ${unclear}. Tell the student about them before solving and do not silently guess.\n\n` : ""
            }The student's instruction: "${asked}"\nThe instruction only says what to do; the problem above is the source of truth. Solve it exactly as written, never change any operator. Do not restate a "Detected Expression" heading.`,
          },
        ],
      }),
    ));

    const answer = `### Detected Expression\n\n\`\`\`text\n${problem}\n\`\`\`\n\n${
      unclear ? `> Some parts were hard to read: ${unclear}\n\n` : ""
    }${solution}`;

    const { error } = await supabase.from("learning_history").insert({
      user_id: userId,
      subject: data.subject,
      question: `[Image] ${asked} — ${problem}`,
      answer,
      input_type: "image",
      language: student.language,
    });
    if (error) console.error("history insert failed", error.message);

    const newBadges = await applyProgress(supabase, userId, XP.image);
    return { answer, xpEarned: XP.image, newBadges };
  });

export const generateQuiz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { subject: string; topic: string; count?: number; grade?: string; language?: string }) => {
    const topic = clean(input.topic, 120);
    if (topic.length < 2) throw new Error("Please enter a topic for your quiz.");
    return {
      subject: clean(input.subject, 40) || "Mathematics",
      topic,
      count: Math.min(10, Math.max(3, Number(input.count) || 5)),
      grade: clean(input.grade, 20),
      language: clean(input.language, 20),
    };
  })
  .handler(async ({ data, context }) => {
    const { groqChat, parseJsonReply } = await import("./groq.server");
    const { quizPrompt } = await import("./prompts.server");
    const { signQuiz } = await import("./quiz.server");
    const { supabase, userId } = context;

    const student = await loadStudent(supabase, userId);
    const raw = await groqChat({
      json: true,
      temperature: 0.7,
      messages: [
        { role: "system", content: "You write school quizzes and reply with JSON only." },
        {
          role: "user",
          content: quizPrompt({
            subject: data.subject,
            topic: data.topic,
            grade: data.grade || student.grade,
            language: data.language || student.language,
            count: data.count,
          }),
        },
      ],
    });

    const parsed = parseJsonReply<{ questions?: QuizQuestion[] }>(raw);
    const questions = (parsed.questions ?? [])
      .filter((q) => Array.isArray(q.options) && q.options.length === 4)
      .slice(0, data.count)
      .map((q) => ({
        question: String(q.question),
        options: q.options.map((o) => String(o)),
        correct_index: Math.min(3, Math.max(0, Number(q.correct_index) || 0)),
        explanation: String(q.explanation ?? ""),
      }));
    if (questions.length === 0) throw new Error("AI_UNAVAILABLE");

    return {
      token: signQuiz({
        subject: data.subject,
        topic: data.topic,
        grade: data.grade || student.grade,
        questions,
      }),
      questions: questions.map((q) => ({ question: q.question, options: q.options })),
    };
  });

export const submitQuiz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { token: string; answers: Array<number | null> }) => ({
    token: String(input.token ?? ""),
    answers: (Array.isArray(input.answers) ? input.answers : []).map((a) =>
      a === null || a === undefined ? null : Number(a),
    ),
  }))
  .handler(async ({ data, context }): Promise<GradedQuiz> => {
    const { verifyQuiz } = await import("./quiz.server");
    const { applyProgress, XP } = await import("./gamification.server");
    const { supabase, userId } = context;

    const quiz = verifyQuiz(data.token);
    const results = quiz.questions.map((q, index) => {
      const selected = data.answers[index] ?? null;
      return {
        index,
        question: q.question,
        options: q.options,
        selected,
        correctIndex: q.correct_index,
        correct: selected === q.correct_index,
        explanation: q.explanation,
      };
    });

    const score = results.filter((r) => r.correct).length;
    const total = results.length;
    const percentage = Math.round((score / total) * 10000) / 100;
    const xpEarned =
      XP.quizBase + score * XP.quizPerCorrect + (percentage >= 80 ? XP.quizHighScoreBonus : 0);

    const { error } = await supabase.from("quiz_results").insert({
      user_id: userId,
      subject: quiz.subject,
      topic: quiz.topic,
      grade: quiz.grade,
      score,
      total_questions: total,
      percentage,
      xp_earned: xpEarned,
    });
    if (error) console.error("quiz insert failed", error.message);

    const newBadges = await applyProgress(supabase, userId, xpEarned);
    return { score, total, percentage, xpEarned, results, newBadges };
  });

export const generateRecommendations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { groqChat } = await import("./groq.server");
    const { recommendationsPrompt } = await import("./prompts.server");
    const { supabase, userId } = context;

    const student = await loadStudent(supabase, userId);
    const [{ data: history }, { data: quizzes }] = await Promise.all([
      supabase
        .from("learning_history")
        .select("subject, question")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(25),
      supabase
        .from("quiz_results")
        .select("subject, topic, percentage")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    const subjectCounts: Record<string, number> = {};
    for (const row of history ?? []) {
      subjectCounts[row.subject] = (subjectCounts[row.subject] ?? 0) + 1;
    }
    const quizSummary =
      (quizzes ?? []).length === 0
        ? "no quizzes taken yet"
        : (quizzes ?? [])
            .map((q) => `${q.subject}/${q.topic}: ${Number(q.percentage)}%`)
            .join(", ");

    const content = await groqChat({
      temperature: 0.6,
      messages: [
        { role: "system", content: "You are EduMate, a caring school study advisor." },
        {
          role: "user",
          content: recommendationsPrompt({
            student,
            recentQuestions: (history ?? []).slice(0, 8).map((h) => h.question),
            subjectCounts,
            quizSummary,
          }),
        },
      ],
    });

    const { error } = await supabase
      .from("recommendations")
      .insert({ user_id: userId, content });
    if (error) console.error("recommendation insert failed", error.message);

    return { content };
  });

export const followUp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { subject: string; question: string; answer: string; mode: string }) => ({
    subject: clean(input.subject, 40) || "Mathematics",
    question: clean(input.question, 1500),
    answer: clean(input.answer, 6000),
    mode: clean(input.mode, 30),
  }))
  .handler(async ({ data, context }) => {
    const { groqChat } = await import("./groq.server");
    const { tutorSystemPrompt } = await import("./prompts.server");
    const { supabase, userId } = context;
    const student = await loadStudent(supabase, userId);

    const asks: Record<string, string> = {
      simpler: "Explain the same thing again, much simpler, as if to a younger student.",
      example: "Give one more clear worked example of this.",
      realworld: "Explain one real-world situation where this is used.",
      practice: "Give me ONE practice question on this with the full solution hidden under a '### Answer' heading.",
    };

    const answer = await groqChat({
      messages: [
        { role: "system", content: tutorSystemPrompt(student, data.subject) },
        { role: "user", content: data.question },
        { role: "assistant", content: data.answer },
        { role: "user", content: asks[data.mode] ?? asks["simpler"]! },
      ],
    });
    return { answer };
  });

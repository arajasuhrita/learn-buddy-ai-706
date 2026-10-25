/** Shared, client-safe constants and types for EduMate AI. */

export const SUBJECTS = ["Telugu", "Hindi", "English", "Mathematics", "Physics", "Chemistry", "Biology", "Social Studies"] as const;
export type Subject = (typeof SUBJECTS)[number];

export const GRADES = Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`);

export const LANGUAGES = ["English", "Telugu", "Hindi"] as const;
export type Language = (typeof LANGUAGES)[number];

export const LEARNING_SPEEDS = ["Slow", "Medium", "Fast"] as const;
export type LearningSpeed = (typeof LEARNING_SPEEDS)[number];

export const SPEECH_LOCALE: Record<string, string> = {
  English: "en-IN",
  Telugu: "te-IN",
  Hindi: "hi-IN",
};

export const INPUT_TYPES = ["text", "image", "voice"] as const;

export type QuizQuestion = {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
};

export type QuizGrade = {
  index: number;
  question: string;
  options: string[];
  selected: number | null;
  correctIndex: number;
  correct: boolean;
  explanation: string;
};

export type GradedQuiz = {
  score: number;
  total: number;
  percentage: number;
  xpEarned: number;
  results: QuizGrade[];
  newBadges: string[];
};

export type TutorResult = {
  answer: string;
  xpEarned: number;
  newBadges: string[];
};

/** Friendly, non-technical error messages. */
export const MESSAGES = {
  aiUnavailable: "EduMate AI is temporarily unavailable. Please try again.",
  imageTooLarge: "Please upload a smaller image.",
  invalidImage: "We couldn't understand this image. Please upload a clearer image.",
  network: "Please check your internet connection and try again.",
  auth: "Email or password is incorrect.",
};

export function friendlyError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  if (/fetch|network|Failed to fetch/i.test(raw)) return MESSAGES.network;
  if (/too large|payload/i.test(raw)) return MESSAGES.imageTooLarge;
  if (/unclear|image/i.test(raw) && /invalid/i.test(raw)) return MESSAGES.invalidImage;
  // Anything server-side is reported as a generic, safe message.
  return raw && raw.length < 160 && !/api|key|token|supabase|groq/i.test(raw)
    ? raw
    : MESSAGES.aiUnavailable;
}

/** Compress + resize an image in the browser before sending it to the server. */
export async function compressImage(file: File, maxSide = 1100, quality = 0.72): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(MESSAGES.invalidImage));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(MESSAGES.invalidImage));
    image.src = dataUrl;
  });

  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

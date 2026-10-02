/** Server-only quiz signing: correct answers never reach the browser in readable form. */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import type { QuizQuestion } from "./edumate";

export type SignedQuiz = {
  subject: string;
  topic: string;
  grade: string;
  questions: QuizQuestion[];
  issuedAt?: number;
};

function key(): Buffer {
  const secret = process.env["QUIZ_SIGNING_SECRET"];
  if (!secret) throw new Error("AI_UNAVAILABLE");
  return createHash("sha256").update(secret).digest();
}

/** AES-256-GCM: encrypts and authenticates, so answers are hidden and tamper-proof. */
export function signQuiz(quiz: SignedQuiz): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([
    cipher.update(JSON.stringify({ ...quiz, issuedAt: Date.now() }), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

export function verifyQuiz(token: string): SignedQuiz {
  try {
    const raw = Buffer.from(token, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const json = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
    const quiz = JSON.parse(json) as SignedQuiz;
    if (!quiz.issuedAt || Date.now() - quiz.issuedAt > 6 * 60 * 60 * 1000) throw new Error("expired");
    return quiz;
  } catch {
    throw new Error("This quiz has expired. Please generate a new one.");
  }
}

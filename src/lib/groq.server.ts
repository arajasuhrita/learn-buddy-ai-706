/** Server-only Groq client. The API key never leaves the server. */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

/** Models are configurable through env so they can be swapped without code changes. */
export function models() {
  return {
    text: process.env["GROQ_TEXT_MODEL"] ?? "openai/gpt-oss-120b",
    vision: process.env["GROQ_VISION_MODEL"] ?? "qwen/qwen3.8-27b",
  };
}

type TextPart = { type: "text"; text: string };
type ImagePart = { type: "image_url"; image_url: { url: string } };
export type GroqMessage = {
  role: "system" | "user" | "assistant";
  content: string | Array<TextPart | ImagePart>;
};

export async function groqChat(opts: {
  messages: GroqMessage[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
  json?: boolean;
}): Promise<string> {
  const apiKey = process.env["GROQ_API_KEY"];
  if (!apiKey) {
    console.error("GROQ_API_KEY is not configured");
    throw new Error("AI_UNAVAILABLE");
  }

  let response: Response;
  for (let attempt = 0; ; attempt++) {
  try {
    response = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: opts.model ?? models().text,
        temperature: opts.temperature ?? 0.5,
        max_completion_tokens: opts.maxTokens ?? 1800,
        ...(opts.json ? { response_format: { type: "json_object" } } : {}),
        messages: opts.messages,
      }),
    });
  } catch (error) {
    console.error("Groq request failed", error);
    throw new Error("AI_UNAVAILABLE");
  }
  // One bounded retry when Groq's per-minute limit is hit.
  if (response.status === 429 && attempt === 0) {
    const wait = Math.min(15, Number(response.headers.get("retry-after")) || 8);
    await response.text().catch(() => "");
    await new Promise((r) => setTimeout(r, wait * 1000));
    continue;
  }
  break;
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("Groq error", response.status, detail.slice(0, 500));
    throw new Error("AI_UNAVAILABLE");
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("AI_UNAVAILABLE");
  return content;
}

/** Extract a JSON object from a model reply that may include prose or fences. */
export function parseJsonReply<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error("AI_UNAVAILABLE");
  }
}

/** Remove <think>…</think> blocks some reasoning models emit. */
export function stripThinking(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

/** Turn stray LaTeX the model sometimes emits into plain readable maths. */
export function tidyMath(text: string): string {
  return text
    .replace(/\\times/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\cdot/g, "·")
    .replace(/\\le(q)?\b/g, "≤")
    .replace(/\\ge(q)?\b/g, "≥")
    .replace(/\\neq/g, "≠")
    .replace(/\\sqrt\{([^}]*)\}/g, "√($1)")
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "($1)/($2)")
    .replace(/\\[()\[\]]/g, "")
    .replace(/\$\$?/g, "");
}

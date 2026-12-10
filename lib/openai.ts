import "server-only";
import OpenAI from "openai";

let client: OpenAI | undefined;

// Lazy so the build does not need OPENAI_API_KEY.
export function getOpenAI() {
  return (client ??= new OpenAI({ timeout: 30_000, maxRetries: 1 }));
}

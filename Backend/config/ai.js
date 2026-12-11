import OpenAI from "openai";

const ai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
  timeout: 30000,
  maxRetries: 0,
});

export function getAiModels(primaryEnvVar = "OPENAI_MODEL") {
  const candidates = [
    process.env[primaryEnvVar],
    process.env.OPENAI_FALLBACK_MODEL,
    process.env.OPENAI_MODEL,
    process.env.OPENAI_MODEL_NAME,
    process.env.OPENAI_ENHANCE_MODEL,
  ]
    .map((model) => (typeof model === "string" ? model.trim() : ""))
    .filter(Boolean);

  return [...new Set(candidates)];
}

export default ai;

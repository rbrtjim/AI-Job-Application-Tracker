import Groq from 'groq-sdk';
import { createGroq } from '@ai-sdk/groq';

export const GROQ_MODEL = 'llama-3.3-70b-versatile';

const apiKey = process.env.GROQ_API_KEY;

if (!apiKey) {
  console.warn('GROQ_API_KEY is not set — AI features will fail until it is configured.');
}

/** Vercel AI SDK provider, used for streaming responses. */
export const groqAI = createGroq({ apiKey });

/**
 * Raw Groq SDK client, used for structured (JSON) completions.
 * The placeholder fallback keeps the constructor from throwing at import time
 * when GROQ_API_KEY is unset — a real request then fails clearly at call time.
 */
export const groqClient = new Groq({ apiKey: apiKey ?? 'missing-groq-api-key' });

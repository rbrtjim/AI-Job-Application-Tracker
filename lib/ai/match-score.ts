import { matchScoreResponseSchema, MatchScoreResponse } from '@/lib/validation/ai';

/**
 * Parses a model response into a validated match score.
 * Tolerates a surrounding Markdown code fence. Throws if the content
 * is not JSON or does not match the expected shape.
 */
export function parseMatchScore(raw: string): MatchScoreResponse {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  let json: unknown;
  try {
    json = JSON.parse(cleaned);
  } catch {
    throw new Error('AI response was not valid JSON');
  }
  return matchScoreResponseSchema.parse(json);
}

import { z } from 'zod';

const MAX_TEXT = 12000;

export const aiRequestSchema = z.object({
  jobDescription: z.string().trim().min(1).max(MAX_TEXT),
  resume: z.string().trim().min(1).max(MAX_TEXT),
  company: z.string().trim().min(1).max(200),
  role: z.string().trim().min(1).max(200),
});

export const matchScoreResponseSchema = z.object({
  score: z.number().int().min(0).max(100),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  summary: z.string(),
});

export type AiRequest = z.infer<typeof aiRequestSchema>;
export type MatchScoreResponse = z.infer<typeof matchScoreResponseSchema>;

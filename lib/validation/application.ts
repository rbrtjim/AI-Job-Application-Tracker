import { z } from 'zod';
import { STATUSES } from '@/lib/types';

const text = (max: number) => z.string().max(max).optional().or(z.literal(''));

export const createApplicationSchema = z.object({
  company: z.string().trim().min(1).max(200),
  role: z.string().trim().min(1).max(200),
  jobUrl: z.string().url().max(2000).optional().or(z.literal('')),
  jobDesc: text(20000),
  salary: text(100),
  notes: text(5000),
});

export const updateApplicationSchema = createApplicationSchema.extend({
  id: z.string().min(1),
});

export const updateStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(STATUSES),
});

export const reorderSchema = z.object({
  id: z.string().min(1),
  status: z.enum(STATUSES),
  order: z.number().int().min(0),
});

export const idSchema = z.object({ id: z.string().min(1) });

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>;

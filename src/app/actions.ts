'use server';

import { prioritizeTasks, PrioritizeTasksInput, PrioritizeTasksOutput } from '@/ai/flows/ai-task-prioritization';
import { z } from 'zod';

const actionSchema = z.array(z.object({
  task: z.string(),
  deadline: z.string(),
}));

export async function getAIPrioritization(tasks: PrioritizeTasksInput): Promise<{ success: boolean; data: PrioritizeTasksOutput | null; error?: string }> {
  const validation = actionSchema.safeParse(tasks);
  if (!validation.success) {
    return { success: false, data: null, error: 'Invalid task data format.' };
  }

  try {
    const result = await prioritizeTasks(tasks);
    return { success: true, data: result };
  } catch (error) {
    console.error('AI Prioritization Error:', error);
    return { success: false, data: null, error: 'Failed to get AI prioritization due to an internal error.' };
  }
}

'use server';
/**
 * @fileOverview This file defines a Genkit flow for AI-powered task prioritization.
 *
 * - prioritizeTasks - A function that takes a list of tasks and their deadlines, and returns an optimal task order or time allocation.
 * - PrioritizeTasksInput - The input type for the prioritizeTasks function.
 * - PrioritizeTasksOutput - The return type for the prioritizeTasks function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PrioritizeTasksInputSchema = z.array(
  z.object({
    task: z.string().describe('The task to be performed.'),
    deadline: z.string().describe('The deadline for the task (e.g., YYYY-MM-DD HH:MM).'),
  })
).describe('A list of tasks with their deadlines.');

export type PrioritizeTasksInput = z.infer<typeof PrioritizeTasksInputSchema>;

const PrioritizeTasksOutputSchema = z.object({
  prioritizedTasks: z.array(
    z.object({
      task: z.string().describe('The task to be performed.'),
      suggestedTime: z.string().optional().describe('Suggested time allocation for the task (e.g., HH:MM).'),
      reason: z.string().describe('Reasoning for the task to be in the optimal order or suggested time allocation.'),
    })
  ).describe('An array of tasks in optimal order with suggested time allocations.'),
}).describe('The prioritized tasks with suggested time allocations.');

export type PrioritizeTasksOutput = z.infer<typeof PrioritizeTasksOutputSchema>;

export async function prioritizeTasks(input: PrioritizeTasksInput): Promise<PrioritizeTasksOutput> {
  return prioritizeTasksFlow(input);
}

const prompt = ai.definePrompt({
  name: 'prioritizeTasksPrompt',
  input: {schema: PrioritizeTasksInputSchema},
  output: {schema: PrioritizeTasksOutputSchema},
  prompt: `You are an AI assistant designed to help users prioritize their tasks based on deadlines.

  Given the following list of tasks and their deadlines, suggest an optimal order for the tasks or suggest time allocations for each task to effectively manage time.
  Explain the reasoning behind the order or time allocation for each task.

  Tasks:
  {{#each this}}
  - Task: {{task}}, Deadline: {{deadline}}
  {{/each}}
  `,
});

const prioritizeTasksFlow = ai.defineFlow(
  {
    name: 'prioritizeTasksFlow',
    inputSchema: PrioritizeTasksInputSchema,
    outputSchema: PrioritizeTasksOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

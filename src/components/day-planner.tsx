'use client';

import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type Task } from '@/types';
import { getAIPrioritization } from '@/app/actions';
import type { PrioritizeTasksOutput } from '@/ai/flows/ai-task-prioritization';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Plus, Trash2, Sparkles, Loader2, Lightbulb, ListTodo } from 'lucide-react';

const taskSchema = z.object({
  text: z.string().min(3, { message: 'Task must be at least 3 characters long.' }),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: 'Use HH:MM format.' }),
});

export function DayPlanner() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [aiResult, setAiResult] = useState<PrioritizeTasksOutput | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof taskSchema>>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      text: '',
      time: '09:00',
    },
  });

  useEffect(() => {
    setIsMounted(true);
    try {
      const storedTasks = localStorage.getItem('dayflow-tasks');
      if (storedTasks) {
        setTasks(JSON.parse(storedTasks));
      }
    } catch (error) {
      console.error('Failed to parse tasks from localStorage', error);
      toast({ title: 'Error', description: 'Could not load saved tasks.', variant: 'destructive'});
    }
  }, [toast]);

  useEffect(() => {
    if (isMounted) {
      localStorage.setItem('dayflow-tasks', JSON.stringify(tasks));
    }
  }, [tasks, isMounted]);

  const onSubmit = (values: z.infer<typeof taskSchema>) => {
    const newTask: Task = {
      id: Date.now().toString(),
      ...values,
      completed: false,
    };
    setTasks(prevTasks => [...prevTasks, newTask].sort((a, b) => a.time.localeCompare(b.time)));
    form.reset();
  };

  const toggleTask = (id: string) => {
    setTasks(tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(task => task.id !== id));
  };

  const handlePrioritize = async () => {
    if (tasks.filter(t => !t.completed).length < 2) {
      toast({
        title: "Not enough tasks",
        description: "You need at least two incomplete tasks to use the AI prioritizer.",
      });
      return;
    }
    setIsLoadingAI(true);
    const tasksToPrioritize = tasks
      .filter(task => !task.completed)
      .map(task => ({ task: task.text, deadline: task.time }));

    const result = await getAIPrioritization(tasksToPrioritize);

    if (result.success && result.data) {
      setAiResult(result.data);
      setIsDialogOpen(true);
    } else {
      toast({
        title: "AI Prioritization Failed",
        description: result.error || "An unknown error occurred.",
        variant: "destructive"
      });
    }
    setIsLoadingAI(false);
  };

  const { completedTasks, totalTasks, progress } = useMemo(() => {
    const totalTasks = tasks.length;
    if (totalTasks === 0) return { completedTasks: 0, totalTasks: 0, progress: 0 };
    const completedTasks = tasks.filter(task => task.completed).length;
    const progress = Math.round((completedTasks / totalTasks) * 100);
    return { completedTasks, totalTasks, progress };
  }, [tasks]);

  if (!isMounted) {
    return <Card className="p-10"><div className="animate-pulse flex space-x-4"><div className="flex-1 space-y-6 py-1"><div className="h-2 bg-slate-200 rounded"></div><div className="space-y-3"><div className="grid grid-cols-3 gap-4"><div className="h-2 bg-slate-200 rounded col-span-2"></div><div className="h-2 bg-slate-200 rounded col-span-1"></div></div><div className="h-2 bg-slate-200 rounded"></div></div></div></div></Card>;
  }

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Day Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
             <span className="text-sm font-medium text-muted-foreground w-32">{completedTasks} of {totalTasks} tasks done</span>
            <Progress value={progress} className="h-2 flex-1" />
            <span className="text-sm font-bold w-12 text-right">{progress}%</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add a New Task</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-start">
              <div className="sm:col-span-3">
                <FormField
                  control={form.control}
                  name="text"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="sr-only">Task Description</FormLabel>
                      <FormControl>
                        <Input placeholder="E.g., Finish project report" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="sm:col-span-1">
                <FormField
                  control={form.control}
                  name="time"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="sr-only">Time (HH:MM)</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <Button type="submit" className="w-full sm:col-span-1">
                <Plus className="mr-2 h-4 w-4" /> Add
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Today's Schedule</CardTitle>
            <CardDescription>Your tasks for the day, in order.</CardDescription>
          </div>
          <Button variant="outline" onClick={handlePrioritize} disabled={isLoadingAI || tasks.filter(t => !t.completed).length < 2}>
            {isLoadingAI ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-4 w-4" />
            )}
            Prioritize
          </Button>
        </CardHeader>
        <CardContent>
          {tasks.length > 0 ? (
            <ul className="space-y-3">
              {tasks.map(task => (
                <li
                  key={task.id}
                  className={cn(
                    "flex items-center gap-4 p-3 rounded-lg border-l-4 transition-all duration-300",
                    task.completed ? 'border-accent bg-accent/20' : 'border-primary bg-card'
                  )}
                >
                  <Checkbox
                    id={`task-${task.id}`}
                    checked={task.completed}
                    onCheckedChange={() => toggleTask(task.id)}
                    aria-label={`Mark ${task.text} as ${task.completed ? 'incomplete' : 'complete'}`}
                    className="h-5 w-5"
                  />
                  <div className="flex-1 cursor-pointer" onClick={() => toggleTask(task.id)}>
                    <p className={cn(
                        "font-medium transition-all",
                        task.completed ? 'line-through text-muted-foreground' : 'text-card-foreground'
                      )}>
                      {task.text}
                    </p>
                    <p className={cn(
                        "text-sm text-muted-foreground transition-all",
                         task.completed && 'line-through'
                       )}>
                      {task.time}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteTask(task.id)} aria-label={`Delete task ${task.text}`}>
                    <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive transition-colors" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-center py-10 border-2 border-dashed rounded-lg bg-muted/50">
              <ListTodo className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-sm font-semibold text-card-foreground">All clear!</h3>
              <p className="mt-1 text-sm text-muted-foreground">Add a task above to get your day started.</p>
            </div>
          )}
        </CardContent>
      </Card>
      
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md md:max-w-lg lg:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              AI-Powered Task Prioritization
            </DialogTitle>
            <DialogDescription>
              Here's a suggested plan to tackle your remaining tasks efficiently.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto p-1 pr-4">
            <ul className="space-y-4">
              {aiResult?.prioritizedTasks.map((pTask, index) => (
                <li key={index} className="p-4 border rounded-lg bg-card shadow-sm">
                  <div className="flex justify-between items-start">
                    <p className="font-semibold text-card-foreground">{index + 1}. {pTask.task}</p>
                    {pTask.suggestedTime && <span className="text-sm font-mono bg-muted px-2 py-1 rounded">{pTask.suggestedTime}</span>}
                  </div>
                  <Separator className="my-2" />
                  <div className="flex items-start gap-3 text-sm text-muted-foreground">
                    <Lightbulb className="h-5 w-5 mt-0.5 shrink-0 text-amber-500" />
                    <p>{pTask.reason}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <DialogFooter>
            <Button onClick={() => setIsDialogOpen(false)}>Got it, thanks!</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

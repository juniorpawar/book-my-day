import { DayPlanner } from '@/components/day-planner';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-start p-4 sm:p-8 md:p-12">
      <div className="w-full max-w-2xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-blue-400">
            DayFlow
          </h1>
          <p className="text-muted-foreground mt-2 max-w-md mx-auto">
            Organize your day with ease and intelligence. Let AI help you focus on what matters most.
          </p>
        </header>
        <DayPlanner />
      </div>
    </main>
  );
}

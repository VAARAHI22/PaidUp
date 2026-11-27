import { Logo } from "@/components/site/logo";

// Placeholder for the app. The real screens come next.
export default function AppHome() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-border bg-background">
        <div className="mx-auto flex h-14 max-w-md items-center px-4">
          <Logo href="/app" />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <h1 className="text-3xl font-bold">The app is on its way.</h1>
        <p className="mt-3 text-muted-foreground">
          This is where you will describe a job and get a quote.
        </p>
      </main>
    </div>
  );
}

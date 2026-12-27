"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto grid max-w-md justify-items-start gap-4 px-4 py-20">
      <h1 className="text-2xl">This page can&apos;t load right now</h1>
      <p className="text-muted-foreground">
        JoinSignal didn&apos;t get an answer from its server. Your data and your join buttons
        aren&apos;t affected by this page.
      </p>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}

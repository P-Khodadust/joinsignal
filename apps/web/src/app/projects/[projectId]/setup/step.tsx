import { cn } from "cn";
import { Check, LoaderCircle } from "lucide-react";
import type { SetupStep } from "@/lib/setup";

/** One connection: what to do on the left, the controls on the right. */
export function Step({
  step: { id, number, title, isDone },
  description,
  children,
}: {
  step: SetupStep;
  description: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <li
      id={id}
      className="group grid scroll-mt-6 grid-cols-[2rem_minmax(0,1fr)] gap-x-4 sm:gap-x-5 lg:grid-cols-[2rem_minmax(0,2fr)_minmax(0,3fr)]"
    >
      <div className="flex flex-col items-center sm:row-span-2 lg:row-span-1" aria-hidden="true">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full border font-heading font-semibold",
            isDone ? "border-primary bg-primary text-primary-foreground" : "border-input",
          )}
        >
          {isDone ? <Check className="size-4" /> : number}
        </span>
        <span
          className={cn(
            "my-2 w-px flex-1 group-last:hidden max-sm:hidden",
            isDone ? "bg-primary" : "bg-input",
          )}
        />
      </div>
      <div className="min-w-0 pb-5 lg:pr-7 lg:pb-14 lg:group-last:pb-0">
        <h2 className="pt-0.5 text-lg">
          {title}
          {isDone && <span className="sr-only"> (done)</span>}
        </h2>
        <div className="mt-1.5 grid max-w-prose gap-3 text-sm text-muted-foreground">
          {description}
        </div>
      </div>
      <div className="grid min-w-0 content-start gap-5 pb-12 group-last:pb-0 max-sm:col-span-2 sm:col-start-2 lg:col-start-3">
        {children}
      </div>
    </li>
  );
}

/** What is connected, at a glance. */
export function Facts({ facts }: { facts: [term: string, value: React.ReactNode][] }) {
  return (
    <dl className="divide-y rounded-lg border text-sm">
      {facts.map(([term, value]) => (
        <div key={term} className="flex justify-between gap-4 px-4 py-3">
          <dt className="text-muted-foreground">{term}</dt>
          <dd className="min-w-0 text-right font-medium wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Waiting({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
      <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden="true" />
      {children}
    </p>
  );
}

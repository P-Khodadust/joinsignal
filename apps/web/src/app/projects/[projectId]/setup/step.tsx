import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function Step({
  number,
  step,
  children,
}: {
  number: number;
  step: { id: string; title: string; isDone: boolean };
  children: React.ReactNode;
}) {
  return (
    <li id={step.id} className="min-w-0 scroll-mt-6 rounded-xl border bg-card px-4 py-5 sm:px-6">
      <div className="flex items-center gap-3">
        <span
          className="flex size-7 shrink-0 items-center justify-center rounded-full border border-input font-heading text-sm font-semibold"
          aria-hidden="true"
        >
          {number}
        </span>
        <h2 className="flex-1 text-lg">{step.title}</h2>
        {step.isDone && (
          <Badge variant="secondary">
            <Check aria-hidden="true" />
            Done
          </Badge>
        )}
      </div>
      <div className="mt-5 grid gap-5 sm:pl-10">{children}</div>
    </li>
  );
}

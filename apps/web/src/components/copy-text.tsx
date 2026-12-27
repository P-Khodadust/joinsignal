"use client";

import { cn } from "cn";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Text to paste somewhere else, with a copy button. */
export function CopyText({
  label,
  text,
  isProse = false,
}: {
  label: string;
  text: string;
  /** For text people read, not code. */
  isProse?: boolean;
}) {
  const [isCopied, setIsCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error("Your browser blocked copying. Select the text instead");
    }
  }

  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="flex items-center justify-between gap-3 border-b bg-background py-1.5 pr-1.5 pl-4">
        <span className="text-sm font-medium">{label}</span>
        <Button variant="outline" size="sm" onClick={copy} aria-label={`Copy: ${label}`}>
          {isCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          <span aria-live="polite">{isCopied ? "Copied" : "Copy"}</span>
        </Button>
      </div>
      <p
        className={cn(
          "px-4 py-3 text-sm wrap-anywhere whitespace-pre-wrap select-all",
          !isProse && "font-mono text-[0.8125rem] leading-relaxed",
        )}
      >
        {text}
      </p>
    </div>
  );
}

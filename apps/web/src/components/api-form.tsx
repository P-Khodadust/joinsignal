"use client";

import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import type { Method } from "@/lib/send";
import { useSend } from "./use-send";

type Props<T> = {
  method: Method;
  path: string;
  /** What to send. Every field by its name, unless given. */
  toBody?: (form: FormData) => unknown;
  submitLabel: string;
  /** Shown for a moment after it worked. */
  savedMessage?: string;
  onSaved?: (data: T) => void;
  /** Clears the fields after it worked, for secrets. */
  resetAfter?: boolean;
  /** Shows the fields, but nothing can be sent. */
  isDisabled?: boolean;
  children: React.ReactNode;
};

export function ApiForm<T = unknown>({
  method,
  path,
  toBody = (form) => Object.fromEntries(form),
  submitLabel,
  savedMessage,
  onSaved,
  resetAfter,
  isDisabled,
  children,
}: Props<T>) {
  const { isPending, error, run } = useSend();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        run<T>(method, path, toBody(new FormData(form)), (data) => {
          if (savedMessage) toast.success(savedMessage);
          if (resetAfter) form.reset();
          onSaved?.(data);
        });
      }}
    >
      <fieldset disabled={isDisabled} className="min-w-0">
        <FieldGroup>
          {children}
          {error && <FieldError>{error}</FieldError>}
          {!isDisabled && (
            <Button type="submit" disabled={isPending} className="self-start">
              {isPending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
              {submitLabel}
            </Button>
          )}
        </FieldGroup>
      </fieldset>
    </form>
  );
}

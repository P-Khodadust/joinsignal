"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { useSend } from "./use-send";

/** Asks before deleting something through the API. */
export function ConfirmButton({
  label,
  question,
  consequence,
  path,
  isDisabled,
  onDone,
}: {
  label: string;
  question: string;
  consequence: string;
  path: string;
  isDisabled?: boolean;
  onDone?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { isPending, error, run } = useSend();

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger disabled={isDisabled} render={<Button variant="destructive" />}>
        {label}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{question}</AlertDialogTitle>
          <AlertDialogDescription>{consequence}</AlertDialogDescription>
          {error && <FieldError>{error}</FieldError>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={isPending}
            onClick={() =>
              run("DELETE", path, undefined, () => {
                setIsOpen(false);
                onDone?.();
              })
            }
          >
            {label}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

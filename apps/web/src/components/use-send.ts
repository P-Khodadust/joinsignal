"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { send, type Method } from "@/lib/send";

/** Sends a change, then shows its result everywhere on the page. */
export function useSend() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function run<T>(method: Method, path: string, body?: unknown, onDone?: (data: T) => void) {
    startTransition(async () => {
      const result = await send<T>(method, path, body);
      setError(result.error);
      if (result.error !== undefined) return;
      onDone?.(result.data);
      router.refresh();
    });
  }
  return { isPending, error, run };
}

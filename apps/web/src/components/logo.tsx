import { cn } from "cn";
import Link from "next/link";

/** A grey ring, an unconfirmed click, meets a green dot, a confirmed join. */
export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("flex w-fit items-center gap-2 font-heading text-lg font-bold", className)}
    >
      <svg viewBox="0 0 30 20" className="h-5 w-7.5" aria-hidden="true">
        <circle
          cx="10"
          cy="10"
          r="7.5"
          fill="none"
          strokeWidth="3"
          className="stroke-unconfirmed"
        />
        <circle
          cx="20"
          cy="10"
          r="9"
          strokeWidth="2"
          className="fill-confirmed stroke-background"
        />
      </svg>
      JoinSignal
    </Link>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto grid max-w-md justify-items-start gap-4 px-4 py-20">
      <h1 className="text-2xl">This page doesn&apos;t exist</h1>
      <p className="text-muted-foreground">
        The address may be wrong, or the page belongs to someone else&apos;s project.
      </p>
      <Link href="/" className={buttonVariants()}>
        Go to the home page
      </Link>
    </main>
  );
}

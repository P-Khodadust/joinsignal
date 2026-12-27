import { DEMO_PROJECT_ID, type Project } from "@joinsignal/contract";
import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { getFromApi } from "@/lib/api";
import { NewProjectForm } from "./new-project-form";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage() {
  const projects = await getFromApi<Project[]>("/api/projects");

  return (
    <main className="mx-auto grid max-w-md gap-6 px-4 py-10 sm:py-16">
      <Logo href="/projects" />
      <div>
        <h1 className="text-2xl">
          {projects.length === 0 ? "Create your first project" : "New project"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          One project tracks one Telegram channel and the websites that send people to it.
        </p>
      </div>
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <NewProjectForm />
      </div>
      <p className="text-sm text-muted-foreground">
        Want to see a full dashboard first?{" "}
        <Link
          href={`/projects/${DEMO_PROJECT_ID}`}
          className="font-medium text-foreground underline underline-offset-4"
        >
          Open the sample project
        </Link>
      </p>
    </main>
  );
}

import type { Project } from "@joinsignal/contract";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { getFromApi, getProject, getSession } from "@/lib/api";
import { Navigation } from "./navigation";
import { ProjectMenu } from "./project-menu";

export default async function ProjectLayout({
  children,
  params,
}: LayoutProps<"/projects/[projectId]">) {
  const { projectId } = await params;
  const [project, session] = await Promise.all([getProject(projectId), getSession()]);
  const projects = session ? await getFromApi<Project[]>("/api/projects") : [];

  return (
    <div className="mx-auto max-w-360 min-h-dvh md:grid md:grid-cols-[14rem_minmax(0,1fr)]">
      <a
        href="#content"
        className="sr-only z-20 bg-card focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="flex items-center justify-between gap-3 border-b px-4 py-2 md:sticky md:top-0 md:h-dvh md:flex-col md:items-stretch md:justify-start md:gap-4 md:border-r md:border-b-0 md:px-3 md:py-5">
        <Logo className="md:px-2" />
        <ProjectMenu
          current={{ id: project.id, name: project.name }}
          projects={projects.map(({ id, name }) => ({ id, name }))}
          email={session?.user.email}
        />
        <Navigation projectId={project.id} />
      </header>
      <main id="content" tabIndex={-1} className="min-w-0 pb-20 outline-none md:pb-0">
        {project.isDemo && (
          <p className="border-b px-4 py-2.5 text-sm text-muted-foreground sm:px-8">
            Everything here is sample data for a made-up channel, and can&apos;t be changed.{" "}
            <Link
              href={session ? "/projects/new" : "/sign-up"}
              className="font-medium text-foreground underline underline-offset-4"
            >
              {session ? "Create your own project" : "Create an account"}
            </Link>
          </p>
        )}
        <div className="grid gap-5 px-4 py-6 sm:px-8">{children}</div>
      </main>
    </div>
  );
}

import type { Project } from "@joinsignal/contract";
import { redirect } from "next/navigation";
import { getFromApi } from "@/lib/api";

/** Where people land after signing in. */
export default async function ProjectsPage() {
  const [first] = await getFromApi<Project[]>("/api/projects");
  redirect(first ? `/projects/${first.id}` : "/projects/new");
}

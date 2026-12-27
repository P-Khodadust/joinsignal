import type { Project } from "@joinsignal/contract";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

/** Reads from the API on the server, as the person who is signed in. */
export async function getFromApi<T>(path: string): Promise<T> {
  const cookie = (await headers()).get("cookie") ?? "";
  const response = await fetch(`${process.env.API_URL}${path}`, { headers: { cookie } });
  if (response.status === 401) redirect("/sign-in");
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`GET ${path} answered ${response.status}`);
  return response.json();
}

export type Session = { user: { email: string } };

/** Null for visitors who aren't signed in. */
export const getSession = () => getFromApi<Session | null>("/api/auth/get-session");

export const getProject = (projectId: string) =>
  getFromApi<Project>(`/api/projects/${encodeURIComponent(projectId)}`);

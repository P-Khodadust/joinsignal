"use client";

import { DEMO_PROJECT_ID } from "@joinsignal/contract";
import { Check, ChevronsUpDown, LogIn, LogOut, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { send } from "@/lib/send";

type Item = { id: string; name: string };

/** Switches between projects, and signs out. */
export function ProjectMenu({
  current,
  projects,
  email,
}: {
  current: Item;
  projects: Item[];
  /** Missing for visitors of the sample project who aren't signed in. */
  email?: string;
}) {
  const router = useRouter();
  const items = [
    ...projects,
    { id: DEMO_PROJECT_ID, name: projects.length > 0 ? "Sample project" : current.name },
  ];

  async function signOut() {
    const { error } = await send("POST", "/api/auth/sign-out", {});
    if (error) toast.error(error);
    else {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" className="min-w-0 justify-between max-md:max-w-48" />}
      >
        <span className="sr-only">Project: </span>
        <span className="truncate">{current.name}</span>
        <ChevronsUpDown className="text-muted-foreground" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Projects</DropdownMenuLabel>
          {items.map(({ id, name }) => (
            <DropdownMenuItem key={id} render={<Link href={`/projects/${id}`} />}>
              <span className="min-w-0 flex-1 truncate">{name}</span>
              {id === current.id && <Check aria-label="Open now" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {email ? (
          <DropdownMenuGroup>
            <DropdownMenuItem render={<Link href="/projects/new" />}>
              <Plus aria-hidden="true" />
              New project
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="truncate">{email}</DropdownMenuLabel>
            <DropdownMenuItem onClick={signOut}>
              <LogOut aria-hidden="true" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuGroup>
        ) : (
          <DropdownMenuItem render={<Link href="/sign-in" />}>
            <LogIn aria-hidden="true" />
            Sign in
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

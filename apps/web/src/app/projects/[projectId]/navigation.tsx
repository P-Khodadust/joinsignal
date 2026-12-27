"use client";

import { ChartNoAxesColumn, List, Megaphone, Plug, Settings } from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

const pages = [
  { segment: null, label: "Overview", icon: ChartNoAxesColumn },
  { segment: "campaigns", label: "Campaigns", icon: Megaphone },
  { segment: "log", label: "Live log", icon: List },
  { segment: "setup", label: "Setup", icon: Plug },
  { segment: "settings", label: "Settings", icon: Settings },
] as const;

/** A sidebar list, or a bar at the bottom of the screen on phones. */
export function Navigation({ projectId }: { projectId: string }) {
  const current = useSelectedLayoutSegment();

  return (
    <nav
      aria-label="Project"
      className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:border-t max-md:bg-card max-md:pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-5 md:flex md:flex-col md:gap-0.5">
        {pages.map(({ segment, label, icon: Icon }) => (
          <li key={label}>
            <Link
              href={`/projects/${projectId}${segment ? `/${segment}` : ""}`}
              aria-current={segment === current ? "page" : undefined}
              className="flex items-center gap-3 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground max-md:h-14 max-md:flex-col max-md:justify-center max-md:gap-1 max-md:text-xs max-md:focus-visible:ring-inset md:h-9 md:px-2.5 md:hover:bg-muted md:aria-[current=page]:bg-muted pointer-coarse:md:h-11"
            >
              <Icon className="size-4.5" aria-hidden="true" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

"use client";

import type { Project } from "@joinsignal/contract";
import { useRouter } from "next/navigation";
import { ConfirmButton } from "@/components/confirm-button";

export function DeleteProject({ project }: { project: Project }) {
  const router = useRouter();

  return (
    <div className="mt-1 grid justify-items-start gap-4">
      <p className="max-w-prose text-sm text-muted-foreground">
        Erases every visit, join and result of this project, and disconnects its bot.
      </p>
      <ConfirmButton
        label="Delete project"
        question={`Delete ${project.name}?`}
        consequence="All its results are erased for good. Buttons that use the join link will still open your channel."
        path={`/api/projects/${project.id}`}
        isDisabled={project.isDemo}
        onDone={() => router.push("/projects")}
      />
    </div>
  );
}

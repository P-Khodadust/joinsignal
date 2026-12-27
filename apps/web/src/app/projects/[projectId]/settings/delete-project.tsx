"use client";

import type { Project } from "@joinsignal/contract";
import { useRouter } from "next/navigation";
import { ConfirmButton } from "@/components/confirm-button";

export function DeleteProject({ project }: { project: Project }) {
  const router = useRouter();

  return (
    <div>
      <ConfirmButton
        label="Delete project"
        question={`Delete ${project.name}?`}
        consequence="All its results are erased for good. Buttons that use the join link will still open your channel."
        path={`/api/projects/${project.id}`}
        onDone={() => router.push("/projects")}
      />
    </div>
  );
}

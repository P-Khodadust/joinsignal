"use client";

import type { Project } from "@joinsignal/contract";
import { useRouter } from "next/navigation";
import { ApiForm } from "@/components/api-form";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function NewProjectForm() {
  const router = useRouter();

  return (
    <ApiForm<Project>
      method="POST"
      path="/api/projects"
      submitLabel="Create project"
      onSaved={(project) => router.push(`/projects/${project.id}/setup`)}
    >
      <Field>
        <FieldLabel htmlFor="name">Project name</FieldLabel>
        <Input id="name" name="name" required maxLength={60} placeholder="Low Fare Alerts" />
      </Field>
      <Field>
        <FieldLabel htmlFor="website">Website your ads lead to</FieldLabel>
        <Input
          id="website"
          name="website"
          required
          inputMode="url"
          autoCapitalize="none"
          placeholder="example.com"
          aria-describedby="website-help"
        />
        <FieldDescription id="website-help">
          Only websites you list can report visits. You can add more later.
        </FieldDescription>
      </Field>
    </ApiForm>
  );
}

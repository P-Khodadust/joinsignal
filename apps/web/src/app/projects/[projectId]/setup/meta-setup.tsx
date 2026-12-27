"use client";

import type { Project } from "@joinsignal/contract";
import { ApiForm } from "@/components/api-form";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { SetupStep } from "@/lib/setup";
import { Facts, Step } from "./step";
import { TestEvent } from "./test-event";

export function MetaSetup({ project, step }: { project: Project; step: SetupStep }) {
  const { id, isDemo, meta } = project;

  const form = (
    <ApiForm
      method="PUT"
      path={`/api/projects/${id}/meta`}
      submitLabel={meta.hasAccessToken ? "Replace pixel and token" : "Connect pixel"}
      savedMessage="Pixel saved"
    >
      <Field>
        <FieldLabel htmlFor="pixelId">Pixel ID</FieldLabel>
        <Input
          id="pixelId"
          name="pixelId"
          required
          inputMode="numeric"
          defaultValue={meta.pixelId ?? ""}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="accessToken">Access token</FieldLabel>
        <Input
          id="accessToken"
          name="accessToken"
          type="password"
          required
          autoComplete="off"
          aria-describedby="accessToken-help"
        />
        <FieldDescription id="accessToken-help">
          Stored encrypted, and never shown again.
        </FieldDescription>
      </Field>
    </ApiForm>
  );

  return (
    <Step
      step={step}
      description={
        <>
          <p>
            In Meta Events Manager, open your pixel. The ID is under its name. For the token, open
            the Settings tab, find Conversions API and choose Generate access token.
          </p>
          <p>
            Is that link missing? Meta only shows it to people with developer access to the
            business.
          </p>
        </>
      }
    >
      {step.isDone ? (
        <Facts
          facts={[
            ["Pixel ID", isDemo ? "Sample pixel" : meta.pixelId],
            ["Access token", isDemo ? "Sample token" : "Stored encrypted"],
            ["Joins are reported as", meta.eventName],
          ]}
        />
      ) : (
        form
      )}
      {meta.hasAccessToken && (
        <>
          <details className="text-sm">
            <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">
              Use another pixel or token
            </summary>
            <div className="mt-5">{form}</div>
          </details>
          <TestEvent projectId={id} />
        </>
      )}
    </Step>
  );
}

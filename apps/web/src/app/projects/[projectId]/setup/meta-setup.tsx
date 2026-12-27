"use client";

import type { Project } from "@joinsignal/contract";
import { ApiForm } from "@/components/api-form";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function MetaSetup({ project: { id, isDemo, meta } }: { project: Project }) {
  const isConnected = isDemo || meta.hasAccessToken;

  return (
    <>
      <p className="max-w-prose text-muted-foreground">
        In Meta Events Manager, open your pixel. The ID is under its name. For the token, go to
        Settings, then Conversions API, and choose Generate access token.
      </p>
      <ApiForm
        method="PUT"
        path={`/api/projects/${id}/meta`}
        submitLabel={isConnected ? "Replace pixel and token" : "Connect pixel"}
        savedMessage="Pixel saved"
        isDisabled={isDemo}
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
            placeholder={isConnected ? "Saved. Paste a new one to replace it" : undefined}
            aria-describedby="accessToken-help"
          />
          <FieldDescription id="accessToken-help">
            Stored encrypted, and never shown again.
          </FieldDescription>
        </Field>
      </ApiForm>
    </>
  );
}

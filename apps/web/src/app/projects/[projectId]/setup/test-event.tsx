"use client";

import type { TestEventResult } from "@joinsignal/contract";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { ApiForm } from "@/components/api-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function TestEvent({ projectId }: { projectId: string }) {
  const [result, setResult] = useState<TestEventResult>();

  return (
    <section aria-labelledby="test-title" className="grid gap-4 border-t pt-5">
      <div>
        <h3 id="test-title">Send a test event</h3>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Checks your pixel ID and token. Meta also counts test events in your ad results, so send
          only a few.
        </p>
      </div>
      <ApiForm<TestEventResult>
        method="POST"
        path={`/api/projects/${projectId}/test-event`}
        submitLabel="Send test event"
        onSaved={setResult}
      >
        <Field>
          <FieldLabel htmlFor="testEventCode">Test code</FieldLabel>
          <Input
            id="testEventCode"
            name="testEventCode"
            required
            autoCapitalize="characters"
            placeholder="TEST12345"
            aria-describedby="testEventCode-help"
          />
          <FieldDescription id="testEventCode-help">
            In Events Manager, open the Test events tab and copy the code shown there.
          </FieldDescription>
        </Field>
      </ApiForm>
      {result && (
        <Alert variant={result.accepted ? "default" : "destructive"}>
          {result.accepted ? (
            <CircleCheck className="text-confirmed!" aria-hidden="true" />
          ) : (
            <TriangleAlert aria-hidden="true" />
          )}
          <AlertTitle>
            {result.accepted ? "Meta accepted the test event" : "Meta didn't accept the test event"}
          </AlertTitle>
          <AlertDescription>
            {result.accepted ? "It also shows up in the Test events tab." : result.message}
          </AlertDescription>
        </Alert>
      )}
    </section>
  );
}

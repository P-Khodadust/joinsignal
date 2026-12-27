"use client";

import { useRouter } from "next/navigation";
import { ApiForm } from "@/components/api-form";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function AuthForm({ isNew }: { isNew: boolean }) {
  const router = useRouter();

  return (
    <ApiForm
      method="POST"
      path={isNew ? "/api/auth/sign-up/email" : "/api/auth/sign-in/email"}
      toBody={(form) => {
        const email = String(form.get("email"));
        // Accounts need a name, but nothing here shows one.
        return { email, password: form.get("password"), ...(isNew && { name: email }) };
      }}
      submitLabel={isNew ? "Create account" : "Sign in"}
      onSaved={() => router.push("/projects")}
    >
      <Field>
        <FieldLabel htmlFor="email">Email</FieldLabel>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </Field>
      <Field>
        <FieldLabel htmlFor="password">Password</FieldLabel>
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={isNew ? 8 : undefined}
          autoComplete={isNew ? "new-password" : "current-password"}
          aria-describedby={isNew ? "password-help" : undefined}
        />
        {isNew && <FieldDescription id="password-help">At least 8 characters.</FieldDescription>}
      </Field>
    </ApiForm>
  );
}

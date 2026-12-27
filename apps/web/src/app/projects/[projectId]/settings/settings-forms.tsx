"use client";

import { eventNameSchema, type Project, type ProjectSettings } from "@joinsignal/contract";
import { ApiForm } from "@/components/api-form";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type Props = { project: Project };

function SettingsForm({
  project,
  toBody,
  children,
}: Props & { toBody: (form: FormData) => ProjectSettings; children: React.ReactNode }) {
  return (
    <ApiForm
      method="PATCH"
      path={`/api/projects/${project.id}`}
      toBody={toBody}
      submitLabel="Save changes"
      savedMessage="Changes saved"
      isDisabled={project.isDemo}
    >
      {children}
    </ApiForm>
  );
}

const text = (form: FormData, name: string) => String(form.get(name));

export function GeneralForm({ project }: Props) {
  return (
    <SettingsForm
      project={project}
      toBody={(form) => ({
        name: text(form, "name"),
        allowedOrigins: text(form, "websites").split(/\s+/).filter(Boolean),
      })}
    >
      <Field>
        <FieldLabel htmlFor="name">Project name</FieldLabel>
        <Input id="name" name="name" required maxLength={60} defaultValue={project.name} />
      </Field>
      <Field>
        <FieldLabel htmlFor="websites">Websites</FieldLabel>
        <Textarea
          id="websites"
          name="websites"
          required
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={project.website.allowedOrigins.join("\n")}
          aria-describedby="websites-help"
        />
        <FieldDescription id="websites-help">
          One per line. Visits from any other website are refused.
        </FieldDescription>
      </Field>
    </SettingsForm>
  );
}

export function JoiningForm({ project }: Props) {
  return (
    <SettingsForm
      project={project}
      toBody={(form) => ({
        eventName: eventNameSchema.parse(form.get("eventName")),
        useJoinRequests: form.has("useJoinRequests"),
      })}
    >
      <Field>
        <FieldLabel htmlFor="eventName">Report a join to Meta as</FieldLabel>
        <NativeSelect
          id="eventName"
          name="eventName"
          defaultValue={project.meta.eventName}
          aria-describedby="eventName-help"
          className="max-w-64"
        >
          {eventNameSchema.options.map((name) => (
            <NativeSelectOption key={name}>{name}</NativeSelectOption>
          ))}
        </NativeSelect>
        <FieldDescription id="eventName-help">
          Choose the same event as the goal of your ad set.
        </FieldDescription>
      </Field>
      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel htmlFor="useJoinRequests">Let the bot approve each person</FieldLabel>
          <FieldDescription id="useJoinRequests-help">
            For private channels. People ask to join, and the bot lets them in right away.
          </FieldDescription>
        </FieldContent>
        <Switch
          id="useJoinRequests"
          name="useJoinRequests"
          defaultChecked={project.telegram.useJoinRequests}
          disabled={project.isDemo}
          aria-describedby="useJoinRequests-help"
        />
      </Field>
    </SettingsForm>
  );
}

export function LandingForm({ project: { landing, ...project } }: Props) {
  return (
    <SettingsForm
      project={{ ...project, landing }}
      toBody={(form) => ({
        slug: text(form, "slug"),
        landingHeadline: text(form, "headline"),
        landingText: text(form, "text"),
      })}
    >
      <Field>
        <FieldLabel htmlFor="slug">Address</FieldLabel>
        <Input
          id="slug"
          name="slug"
          required
          minLength={3}
          maxLength={40}
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={landing.slug}
          aria-describedby="slug-help"
        />
        <FieldDescription id="slug-help" className="wrap-anywhere">
          Now at {landing.url}. Ads that use the old address stop working when you change it.
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="headline">Headline</FieldLabel>
        <Input
          id="headline"
          name="headline"
          maxLength={120}
          defaultValue={landing.headline ?? ""}
          placeholder={`Join ${project.telegram.channelTitle ?? project.name}`}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="text">Text</FieldLabel>
        <Textarea
          id="text"
          name="text"
          maxLength={600}
          defaultValue={landing.text ?? ""}
          placeholder="What people get in your channel, and how often"
        />
      </Field>
    </SettingsForm>
  );
}

export function RetentionForm({ project }: Props) {
  return (
    <SettingsForm
      project={project}
      toBody={(form) => ({ retentionDays: Number(form.get("retentionDays")) })}
    >
      <Field>
        <FieldLabel htmlFor="retentionDays">Keep visitor details for</FieldLabel>
        <div className="flex items-center gap-3">
          <Input
            id="retentionDays"
            name="retentionDays"
            type="number"
            required
            min={8}
            max={730}
            defaultValue={project.retentionDays}
            aria-describedby="retentionDays-unit retentionDays-help"
            className="w-24"
          />
          <span id="retentionDays-unit" className="text-sm">
            days
          </span>
        </div>
        <FieldDescription id="retentionDays-help">Between 8 and 730 days.</FieldDescription>
      </Field>
    </SettingsForm>
  );
}

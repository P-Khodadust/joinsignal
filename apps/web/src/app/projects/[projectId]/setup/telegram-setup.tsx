"use client";

import type { Project } from "@joinsignal/contract";
import { LoaderCircle } from "lucide-react";
import { ApiForm } from "@/components/api-form";
import { ConfirmButton } from "@/components/confirm-button";
import { buttonVariants } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function TelegramSetup({ project }: { project: Project }) {
  const { botUsername, channelTitle, isReady } = project.telegram;
  const path = `/api/projects/${project.id}/bot`;

  if (!botUsername) {
    return (
      <>
        <p className="max-w-prose text-muted-foreground">
          A bot of your own creates a personal invite link for every visitor and sees who joins with
          it. To make one, open{" "}
          <a
            href="https://t.me/BotFather"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-foreground underline underline-offset-4"
          >
            @BotFather
          </a>{" "}
          in Telegram, send <b className="font-medium text-foreground">/newbot</b> and follow the
          questions. It answers with a token.
        </p>
        <ApiForm
          method="PUT"
          path={path}
          submitLabel="Connect bot"
          savedMessage="Bot connected"
          resetAfter
        >
          <Field>
            <FieldLabel htmlFor="token">Bot token</FieldLabel>
            <Input
              id="token"
              name="token"
              type="password"
              required
              autoComplete="off"
              aria-describedby="token-help"
            />
            <FieldDescription id="token-help">
              Stored encrypted, and never shown again. Use a new bot: JoinSignal takes over its
              messages.
            </FieldDescription>
          </Field>
        </ApiForm>
      </>
    );
  }

  return (
    <>
      {isReady ? (
        <p>
          <b className="font-medium">@{botUsername}</b> invites people to{" "}
          <b className="font-medium">{channelTitle}</b>.
        </p>
      ) : (
        <div className="grid justify-items-start gap-4">
          <p className="max-w-prose">
            <b className="font-medium">@{botUsername}</b> is connected. Now make it an admin of your
            channel. It only needs the right to add members.
          </p>
          <a
            href={`https://t.me/${botUsername}?startchannel&admin=invite_users`}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants()}
          >
            Choose channel in Telegram
          </a>
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Waiting for the bot to become an admin
          </p>
        </div>
      )}
      <div>
        <ConfirmButton
          label="Disconnect bot"
          question={`Disconnect @${botUsername}?`}
          consequence="New visitors can't get invite links, and new joins won't be counted, until you connect a bot again. Your results stay."
          path={path}
          isDisabled={project.isDemo}
        />
      </div>
    </>
  );
}

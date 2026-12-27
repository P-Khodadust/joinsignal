"use client";

import type { Project } from "@joinsignal/contract";
import { ApiForm } from "@/components/api-form";
import { ConfirmButton } from "@/components/confirm-button";
import { buttonVariants } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { SetupStep } from "@/lib/setup";
import { Facts, Step, Waiting } from "./step";

const strong = "font-medium text-foreground";

export function TelegramSetup({ project, step }: { project: Project; step: SetupStep }) {
  const { botUsername, channelTitle, isReady } = project.telegram;
  const path = `/api/projects/${project.id}/bot`;

  if (!botUsername) {
    return (
      <Step
        step={step}
        description={
          <>
            <p>
              A bot of your own creates a personal invite link for every visitor and sees who joins
              with it.
            </p>
            <p>
              To make one, open{" "}
              <a
                href="https://t.me/BotFather"
                target="_blank"
                rel="noreferrer"
                className={`${strong} underline underline-offset-4`}
              >
                @BotFather
              </a>{" "}
              in Telegram, send <b className={strong}>/newbot</b> and follow the questions. It
              answers with a token.
            </p>
          </>
        }
      >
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
      </Step>
    );
  }

  return (
    <Step
      step={step}
      description={
        isReady ? (
          <p>
            The bot creates a personal invite link for every visitor and sees who joins with it.
          </p>
        ) : (
          <p>Now make the bot an admin of your channel. It only needs the right to add members.</p>
        )
      }
    >
      <Facts
        facts={[
          ["Bot", `@${botUsername}`],
          ["Channel", isReady ? channelTitle : "Not chosen yet"],
        ]}
      />
      {!isReady && <Waiting>Waiting for the bot to become an admin</Waiting>}
      <div className="flex flex-wrap gap-3 empty:hidden">
        {!isReady && (
          <a
            href={`https://t.me/${botUsername}?startchannel&admin=invite_users`}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants()}
          >
            Choose channel in Telegram
          </a>
        )}
        {!project.isDemo && (
          <ConfirmButton
            label="Disconnect bot"
            question={`Disconnect @${botUsername}?`}
            consequence="New visitors can't get invite links, and new joins won't be counted, until you connect a bot again. Your results stay."
            path={path}
          />
        )}
      </div>
    </Step>
  );
}

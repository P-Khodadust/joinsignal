import type { Project } from "@joinsignal/contract";
import Link from "next/link";
import { CopyText } from "@/components/copy-text";
import type { SetupStep } from "@/lib/setup";
import { Step, Waiting } from "./step";

const linkStyle = "font-medium text-foreground underline underline-offset-4";

export function WebsiteSetup({ project, step }: { project: Project; step: SetupStep }) {
  const { snippet, joinLink, allowedOrigins, hasVisits } = project.website;

  return (
    <Step
      step={step}
      description={
        <>
          <p>
            Paste the snippet before the closing head tag, or into your site builder&apos;s custom
            code setting. Then use the join link for every join button.
          </p>
          <p>
            No website?{" "}
            <a href={project.landing.url} target="_blank" rel="noreferrer" className={linkStyle}>
              Use the ready-made page
            </a>{" "}
            and point your ads at it. You can edit its text in Settings.
          </p>
        </>
      }
    >
      <div className="grid gap-2.5">
        <CopyText label="Snippet for every page" text={snippet} />
        <p className="text-sm text-muted-foreground">
          Works on {allowedOrigins.map((site) => new URL(site).host).join(", ")}.{" "}
          <Link href={`/projects/${project.id}/settings`} className={linkStyle}>
            Change websites
          </Link>
        </p>
      </div>
      {joinLink ? (
        <div className="grid gap-2.5">
          <CopyText label="Link for your join buttons" text={joinLink} />
          <p className="text-sm text-muted-foreground">
            Keep the ending: it tells the snippet to swap in the visitor&apos;s personal link. If
            JoinSignal is ever down, the button still opens your channel.
          </p>
        </div>
      ) : (
        <div className="rounded-lg bg-background px-4 py-3 text-sm">
          <p className="font-medium">Link for your join buttons</p>
          <p className="mt-0.5 text-muted-foreground">
            {project.isDemo
              ? "The sample channel isn't real, so it has no link."
              : "Your link appears here once the bot is an admin of your channel."}
          </p>
        </div>
      )}
      {!hasVisits && (
        <Waiting>Waiting for the first visit. Open your website once to check the snippet.</Waiting>
      )}
    </Step>
  );
}

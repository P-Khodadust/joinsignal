import type { Project } from "@joinsignal/contract";
import Link from "next/link";
import { CopyText } from "@/components/copy-text";

const linkStyle = "font-medium text-foreground underline underline-offset-4";

export function WebsiteSetup({ project }: { project: Project }) {
  const { snippet, joinLink, allowedOrigins, hasVisits } = project.website;

  return (
    <>
      <div className="grid gap-3">
        <CopyText label="Snippet for every page" text={snippet} />
        <p className="max-w-prose text-sm text-muted-foreground">
          Paste it before the closing head tag, or into your site builder&apos;s custom code
          setting. It works on {allowedOrigins.map((site) => new URL(site).host).join(", ")}.{" "}
          <Link href={`/projects/${project.id}/settings`} className={linkStyle}>
            Change websites
          </Link>
        </p>
      </div>
      <div className="grid gap-3">
        {joinLink ? (
          <CopyText label="Link for your join buttons" text={joinLink} />
        ) : (
          <p className="text-sm font-medium">Link for your join buttons</p>
        )}
        <p className="max-w-prose text-sm text-muted-foreground">
          {joinLink
            ? "Keep the ending: it tells the snippet to swap in the visitor's personal link. If JoinSignal is ever down, the button still opens your channel."
            : project.isDemo
              ? "The sample channel isn't real, so it has no link."
              : "Your link appears here once the bot is an admin of your channel."}
        </p>
      </div>
      <p className="max-w-prose text-sm text-muted-foreground">
        No website?{" "}
        <a href={project.landing.url} target="_blank" rel="noreferrer" className={linkStyle}>
          Use the ready-made page
        </a>{" "}
        and point your ads at it. You can edit its text in Settings.
      </p>
      {!hasVisits && (
        <p role="status" className="text-sm">
          No visits yet. Open your website once to check that the snippet works.
        </p>
      )}
    </>
  );
}

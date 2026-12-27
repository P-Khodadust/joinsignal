import type { Metadata } from "next";
import { CopyText } from "@/components/copy-text";
import { Panel } from "@/components/panel";
import { getProject } from "@/lib/api";
import { PageHeader } from "../page-header";
import { DeleteProject } from "./delete-project";
import { privacyNote } from "./privacy-note";
import { GeneralForm, JoiningForm, LandingForm, RetentionForm } from "./settings-forms";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({
  params,
}: PageProps<"/projects/[projectId]/settings">) {
  const { projectId } = await params;
  const project = await getProject(projectId);

  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid max-w-3xl gap-5">
        <Panel title="Project">
          <GeneralForm project={project} />
        </Panel>
        <Panel
          title="Joining and reporting"
          description="Changes apply to people who click from now on."
        >
          <JoiningForm project={project} />
        </Panel>
        <Panel
          title="Ready-made page"
          description="A simple page for ads that don't lead to a website of yours."
          action={
            <a
              href={project.landing.url}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium underline underline-offset-4"
            >
              Open page
            </a>
          }
        >
          <LandingForm project={project} />
        </Panel>
        <Panel
          title="Data and privacy"
          description="Once a day, JoinSignal erases what could identify older visitors: IP address, browser type and click IDs. Your results stay."
        >
          <RetentionForm project={project} />
          <div className="mt-6 border-t pt-5">
            <CopyText label="Privacy note for your website" text={privacyNote(project)} />
            <p className="mt-3 max-w-prose text-sm text-muted-foreground">
              A starting point, not legal advice. In some countries you also need consent before the
              snippet may run.
            </p>
          </div>
        </Panel>
        <Panel title="Delete project">
          <DeleteProject project={project} />
        </Panel>
      </div>
    </>
  );
}

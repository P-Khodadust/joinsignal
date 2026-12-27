import type { Metadata } from "next";
import { CopyText } from "@/components/copy-text";
import { getProject } from "@/lib/api";
import { PageHeader } from "../page-header";
import { DeleteProject } from "./delete-project";
import { privacyNote } from "./privacy-note";
import { Section } from "./section";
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
      <div className="divide-y rounded-xl border bg-card">
        <Section
          title="Project"
          description={<p>Its name in this dashboard, and the websites it may count visits on.</p>}
        >
          <GeneralForm project={project} />
        </Section>
        <Section
          title="Joining and reporting"
          description={
            <p>
              How people get into your channel, and what Meta hears about it. Changes apply to
              people who click from now on.
            </p>
          }
        >
          <JoiningForm project={project} />
        </Section>
        <Section
          title="Ready-made page"
          description={
            <>
              <p>A simple page for ads that don&apos;t lead to a website of yours.</p>
              <a
                href={project.landing.url}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-foreground underline underline-offset-4"
              >
                Open page
              </a>
            </>
          }
        >
          <LandingForm project={project} />
        </Section>
        <Section
          title="Data and privacy"
          description={
            <>
              <p>
                Once a day, JoinSignal erases what could identify older visitors: IP address,
                browser type and click IDs. Your results stay.
              </p>
              <p>
                The privacy note is a starting point, not legal advice. In some countries you also
                need consent before the snippet may run.
              </p>
            </>
          }
        >
          <RetentionForm project={project} />
          <CopyText label="Privacy note for your website" text={privacyNote(project)} isProse />
        </Section>
        {!project.isDemo && (
          <Section
            title="Delete project"
            description={
              <p>Erases every visit, join and result of this project, and disconnects its bot.</p>
            }
          >
            <DeleteProject project={project} />
          </Section>
        )}
      </div>
    </>
  );
}

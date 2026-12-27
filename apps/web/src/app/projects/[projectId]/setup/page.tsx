import type { Metadata } from "next";
import { AutoRefresh } from "@/components/auto-refresh";
import { getProject } from "@/lib/api";
import { setupSteps } from "@/lib/setup";
import { PageHeader } from "../page-header";
import { MetaSetup } from "./meta-setup";
import { Step } from "./step";
import { TelegramSetup } from "./telegram-setup";
import { TestEvent } from "./test-event";
import { WebsiteSetup } from "./website-setup";

export const metadata: Metadata = { title: "Setup" };

export default async function SetupPage({ params }: PageProps<"/projects/[projectId]/setup">) {
  const { projectId } = await params;
  const project = await getProject(projectId);
  const [telegram, website, meta] = setupSteps(project);

  return (
    <>
      <PageHeader
        title="Setup"
        description="Three connections, in this order. About ten minutes with your accounts at hand."
      />
      <ol className="grid max-w-3xl gap-5">
        <Step number={1} step={telegram}>
          <TelegramSetup project={project} />
        </Step>
        <Step number={2} step={website}>
          <WebsiteSetup project={project} />
        </Step>
        <Step number={3} step={meta}>
          <MetaSetup project={project} />
          {project.meta.hasAccessToken && <TestEvent projectId={project.id} />}
        </Step>
      </ol>
      {/* Notices the bot becoming an admin, and the first visit. */}
      {!(telegram.isDone && website.isDone) && <AutoRefresh seconds={5} />}
    </>
  );
}

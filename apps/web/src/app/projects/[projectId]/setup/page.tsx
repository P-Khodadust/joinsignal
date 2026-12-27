import type { Metadata } from "next";
import { AutoRefresh } from "@/components/auto-refresh";
import { getProject } from "@/lib/api";
import { setupSteps } from "@/lib/setup";
import { PageHeader } from "../page-header";
import { MetaSetup } from "./meta-setup";
import { TelegramSetup } from "./telegram-setup";
import { WebsiteSetup } from "./website-setup";

export const metadata: Metadata = { title: "Setup" };

export default async function SetupPage({ params }: PageProps<"/projects/[projectId]/setup">) {
  const { projectId } = await params;
  const project = await getProject(projectId);
  const [telegram, website, meta] = setupSteps(project);
  const done = [telegram, website, meta].filter((step) => step.isDone).length;

  return (
    <>
      <PageHeader
        title="Setup"
        description={
          done === 3
            ? "Everything is connected. Confirmed joins are sent to Meta."
            : `${done} of 3 connected. About ten minutes in all, with your accounts at hand.`
        }
      />
      <ol className="rounded-xl border bg-card px-4 py-6 sm:p-8">
        <TelegramSetup project={project} step={telegram} />
        <WebsiteSetup project={project} step={website} />
        <MetaSetup project={project} step={meta} />
      </ol>
      {/* Notices the bot becoming an admin, and the first visit. */}
      {!(telegram.isDone && website.isDone) && <AutoRefresh seconds={5} />}
    </>
  );
}

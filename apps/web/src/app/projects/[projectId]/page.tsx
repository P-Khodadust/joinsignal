import type { Activity, Project } from "@joinsignal/contract";
import { Circle, CircleCheck, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/auto-refresh";
import { Panel } from "@/components/panel";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { getFromApi, getProject } from "@/lib/api";
import { buildKpis, plural } from "@/lib/figures";
import { setupSteps } from "@/lib/setup";
import { ActivityList } from "./activity-list";
import { CampaignTable } from "./campaign-table";
import { DailyChart } from "./daily-chart";
import { FunnelPanel } from "./funnel-panel";
import { PageHeader } from "./page-header";
import { getReport, PeriodPicker, readPeriod } from "./period";

export const metadata: Metadata = { title: "Overview" };

const LOG_ROWS = 6;
const CAMPAIGN_ROWS = 5;

export default async function OverviewPage({
  params,
  searchParams,
}: PageProps<"/projects/[projectId]">) {
  const { projectId } = await params;
  const days = readPeriod(await searchParams);
  const project = await getProject(projectId);
  const { channelTitle } = project.telegram;
  if (!project.website.hasVisits) return <GetStarted project={project} />;

  const [report, activity] = await Promise.all([
    getReport(projectId, days),
    getFromApi<Activity[]>(`/api/projects/${projectId}/activity`),
  ]);

  return (
    <>
      <PageHeader title={project.name} description={channelTitle !== project.name && channelTitle}>
        <PeriodPicker days={days} />
      </PageHeader>
      <SetupWarning project={project} />
      <FunnelPanel
        funnel={report.current}
        days={days}
        unattributedJoins={report.unattributedJoins}
      />
      <dl className="grid grid-cols-2 overflow-hidden rounded-xl border bg-border gap-px xl:grid-cols-4">
        {buildKpis(report.current, report.previous, days).map(({ label, value, note }) => (
          <div key={label} className="bg-card px-4 py-4 sm:px-6">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-heading text-2xl font-semibold sm:text-3xl">{value}</dd>
            <dd className="mt-0.5 text-sm text-muted-foreground">{note}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <Panel title="Visits and joins per day" className="flex flex-col">
          <DailyChart daily={report.daily} />
        </Panel>
        <Panel
          title="Live log"
          action={<SeeAll href={`/projects/${projectId}/log`} label="the live log" />}
        >
          <div className="mt-2">
            <ActivityList activity={activity.slice(0, LOG_ROWS)} />
          </div>
        </Panel>
      </div>
      <Panel
        title="Campaigns"
        action={
          <SeeAll href={`/projects/${projectId}/campaigns?days=${days}`} label="all campaigns" />
        }
      >
        <CampaignTable campaigns={report.campaigns.slice(0, CAMPAIGN_ROWS)} isSummary />
      </Panel>
      <AutoRefresh seconds={30} />
    </>
  );
}

function SeeAll({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="text-sm font-medium underline underline-offset-4">
      See {label}
    </Link>
  );
}

/** What a brand-new account sees instead of a page full of zeros. */
function GetStarted({ project }: { project: Project }) {
  const steps = setupSteps(project);
  const next = steps.find((step) => !step.isDone);

  return (
    <>
      <PageHeader title={project.name} />
      <Panel
        title={`${plural(steps.filter((step) => !step.isDone).length, "step")} until your first results`}
        description="Your funnel, campaigns and live log appear here with the first visit from your website."
        className="max-w-2xl"
      >
        <ol className="mt-5 grid gap-3">
          {steps.map(({ id, title, isDone }) => (
            <li key={id} className="flex items-center gap-3">
              {isDone ? (
                <CircleCheck className="size-5" aria-label="Done:" />
              ) : (
                <Circle className="size-5 text-unconfirmed" aria-label="To do:" />
              )}
              <span className={isDone ? "text-muted-foreground" : "font-medium"}>{title}</span>
            </li>
          ))}
        </ol>
        <Link
          href={`/projects/${project.id}/setup#${next?.id}`}
          className={buttonVariants({ className: "mt-6" })}
        >
          Continue setup
        </Link>
      </Panel>
      <AutoRefresh seconds={10} />
    </>
  );
}

function SetupWarning({ project }: { project: Project }) {
  const { isReady, botUsername, channelTitle } = project.telegram;
  const next = setupSteps(project).find((step) => !step.isDone);
  if (!next) return null;
  const lostRights = !isReady && botUsername && channelTitle;

  return (
    <Alert variant="warning">
      <TriangleAlert aria-hidden="true" />
      <AlertTitle>
        {lostRights ? "The bot can't invite people any more" : "Joins don't reach Meta yet"}
      </AlertTitle>
      <AlertDescription>
        {lostRights
          ? `Make @${botUsername} an admin of ${channelTitle} again, with the right to add members. `
          : `Still to do: ${next.title}. `}
        <Link href={`/projects/${project.id}/setup#${next.id}`}>Open setup</Link>
      </AlertDescription>
    </Alert>
  );
}

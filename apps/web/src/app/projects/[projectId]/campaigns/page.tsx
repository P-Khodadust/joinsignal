import { Megaphone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Panel } from "@/components/panel";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { getProject } from "@/lib/api";
import { CampaignTable } from "../campaign-table";
import { PageHeader } from "../page-header";
import { getReport, PeriodPicker, readPeriod } from "../period";

export const metadata: Metadata = { title: "Campaigns" };

const UTM_EXAMPLE = "?utm_source={{site_source_name}}&utm_campaign={{campaign.name}}";

export default async function CampaignsPage({
  params,
  searchParams,
}: PageProps<"/projects/[projectId]/campaigns">) {
  const { projectId } = await params;
  const days = readPeriod(await searchParams);
  const [project, report] = await Promise.all([getProject(projectId), getReport(projectId, days)]);

  if (!project.website.hasVisits) {
    return (
      <>
        <PageHeader title="Campaigns" />
        <div className="rounded-xl border bg-card">
          <Empty className="py-14">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Megaphone aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>No campaigns yet</EmptyTitle>
              <EmptyDescription>
                Campaigns appear here by themselves with the first visit from an ad that has UTM
                tags in its link.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Link href={`/projects/${projectId}/setup`} className="font-medium underline">
                Open setup
              </Link>
            </EmptyContent>
          </Empty>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Campaigns" description="Sorted by confirmed joins">
        <PeriodPicker days={days} />
      </PageHeader>
      <Panel
        title="Which ads bring members who stay"
        description="Compare the last column too: a campaign can win on clicks and still lose its members within a week."
      >
        <CampaignTable campaigns={report.campaigns} />
      </Panel>
      <Panel
        title="Tag your ads"
        description="Campaign names come from the link in your ad. In Meta Ads Manager, paste this into the ad's URL parameters, and Meta fills in the names."
        className="max-w-3xl"
      >
        <p className="mt-4 rounded-lg bg-muted px-3 py-2.5 text-sm wrap-anywhere select-all">
          {UTM_EXAMPLE.slice(1)}
        </p>
      </Panel>
    </>
  );
}

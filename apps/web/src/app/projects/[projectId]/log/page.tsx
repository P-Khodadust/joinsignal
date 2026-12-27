import type { Activity } from "@joinsignal/contract";
import { List } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/auto-refresh";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { getFromApi } from "@/lib/api";
import { ActivityList } from "../activity-list";
import { PageHeader } from "../page-header";

export const metadata: Metadata = { title: "Live log" };

export default async function LogPage({ params }: PageProps<"/projects/[projectId]/log">) {
  const { projectId } = await params;
  const activity = await getFromApi<Activity[]>(
    `/api/projects/${encodeURIComponent(projectId)}/activity`,
  );

  return (
    <>
      <PageHeader title="Live log" description="The latest 50 events. Updates every 5 seconds." />
      <div className="max-w-3xl rounded-xl border bg-card px-4 py-2 sm:px-6">
        {activity.length > 0 ? (
          <ActivityList activity={activity} withDetails />
        ) : (
          <Empty className="py-14">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <List aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Waiting for the first visit</EmptyTitle>
              <EmptyDescription>
                Open your website with the snippet installed, and the visit shows up here within
                seconds.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Link href={`/projects/${projectId}/setup`} className="font-medium underline">
                Open setup
              </Link>
            </EmptyContent>
          </Empty>
        )}
      </div>
      <AutoRefresh seconds={5} />
    </>
  );
}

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
import { groupByAge } from "@/lib/figures";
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
      <PageHeader title="Live log" description="The latest 50 events">
        <p className="flex items-center gap-2.5 rounded-full border bg-card px-3.5 py-1.5 text-sm font-medium">
          <span className="relative flex size-2" aria-hidden="true">
            <span className="absolute inset-0 animate-ping rounded-full bg-foreground opacity-60" />
            <span className="size-2 rounded-full bg-foreground" />
          </span>
          Updates by itself
        </p>
      </PageHeader>
      <div className="overflow-hidden rounded-xl border bg-card">
        {groupByAge(activity, new Date()).map(({ title, items }) => (
          <section key={title} className="group">
            <h2 className="border-b bg-muted/60 px-4 py-2 font-sans text-sm font-medium tracking-normal text-muted-foreground group-not-first:border-t sm:px-6">
              {title}
            </h2>
            <div className="px-4 sm:px-6">
              <ActivityList activity={items} isWide />
            </div>
          </section>
        ))}
        {activity.length === 0 && (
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

import { JOIN_LINK_SUFFIX, type LandingPage } from "@joinsignal/contract";
import type { Metadata } from "next";
import { buttonVariants } from "@/components/ui/button";
import { getFromApi } from "@/lib/api";

const getLanding = async ({ params }: PageProps<"/l/[slug]">) =>
  getFromApi<LandingPage>(`/api/landing/${encodeURIComponent((await params).slug)}`);

export async function generateMetadata(props: PageProps<"/l/[slug]">): Promise<Metadata> {
  const { headline, text } = await getLanding(props);
  return { title: { absolute: headline }, description: text };
}

/** The ready-made page that ads can lead to. Uses the same snippet as any other website. */
export default async function LandingPageRoute(props: PageProps<"/l/[slug]">) {
  const page = await getLanding(props);

  return (
    <div className="flex min-h-dvh flex-col px-5 sm:px-8">
      {!page.isDemo && <script async src={page.scriptUrl} data-joinsignal={page.projectId} />}
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center py-14">
        {page.channelTitle && (
          <p className="font-heading text-lg font-semibold text-muted-foreground">
            {page.channelTitle}
          </p>
        )}
        <h1 className="mt-3 text-3xl wrap-anywhere sm:text-4xl">{page.headline}</h1>
        {page.text && (
          <p className="mt-4 text-lg whitespace-pre-line wrap-anywhere text-muted-foreground">
            {page.text}
          </p>
        )}
        {page.channelLink ? (
          <a
            href={page.channelLink + JOIN_LINK_SUFFIX}
            className={buttonVariants({
              size: "lg",
              className: "mt-8 h-13 text-lg sm:self-start sm:px-8",
            })}
          >
            Join on Telegram
          </a>
        ) : (
          <p className="mt-8 rounded-xl border bg-card px-4 py-3 text-sm">
            {page.isDemo
              ? "This is a sample page for a made-up channel. On a real one, the join button is here."
              : "This channel isn't open for new members yet."}
          </p>
        )}
      </main>
      <footer className="mx-auto w-full max-w-xl border-t py-5 text-xs text-muted-foreground">
        <details>
          <summary className="w-fit cursor-pointer hover:text-foreground">
            What this page records
          </summary>
          <p className="mt-2 max-w-prose">
            The page address with its ad campaign and click ID, Meta&apos;s browser ID, your IP
            address and browser type. If you join, these go to Meta together with a scrambled ID, so
            that the channel sees which ads work. After {page.retentionDays} days, everything that
            could identify you is erased, except the scrambled ID. Your Telegram name, phone number
            and messages are never stored.
          </p>
        </details>
      </footer>
    </div>
  );
}

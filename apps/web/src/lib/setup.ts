import type { Project } from "@joinsignal/contract";

/** The three things a project needs before joins reach Meta. */
export function setupSteps({ isDemo, telegram, website, meta }: Project) {
  return [
    { id: "telegram", title: "Connect your Telegram channel", isDone: telegram.isReady },
    { id: "website", title: "Add JoinSignal to your website", isDone: website.hasVisits },
    { id: "meta", title: "Connect your Meta pixel", isDone: isDemo || meta.hasAccessToken },
  ] as const;
}

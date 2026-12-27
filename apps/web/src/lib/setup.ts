import type { Project } from "@joinsignal/contract";

/** The three things a project needs before joins reach Meta. */
export function setupSteps({ isDemo, telegram, website, meta }: Project) {
  return [
    { id: "telegram", number: 1, title: "Connect your Telegram channel", isDone: telegram.isReady },
    {
      id: "website",
      number: 2,
      title: "Add JoinSignal to your website",
      isDone: website.hasVisits,
    },
    {
      id: "meta",
      number: 3,
      title: "Connect your Meta pixel",
      isDone: isDemo || meta.hasAccessToken,
    },
  ] as const;
}

export type SetupStep = ReturnType<typeof setupSteps>[number];

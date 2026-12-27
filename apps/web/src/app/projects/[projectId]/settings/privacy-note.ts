import type { Project } from "@joinsignal/contract";

/** Says what the API really stores, sends and erases. Keep it in step with the Visit and Join tables. */
export const privacyNote = ({ telegram, retentionDays }: Project) =>
  `When you visit this website, we store the address of the page you opened (including the ad campaign and Meta's click ID, if you came from an ad), Meta's browser ID, your IP address and your browser type.

If you then join ${telegram.channelTitle ?? "our Telegram channel"} with the button on this website, we tell Meta that this visit led to a join, so that we can see which ads work. We send Meta the details above and a scrambled ID that doesn't reveal your Telegram account. We don't store your Telegram name, phone number or messages.

After ${retentionDays} days we erase the click ID, Meta's browser ID, your IP address and your browser type. We keep the page, the campaign name and the scrambled ID, to count how many people joined and stayed.`;

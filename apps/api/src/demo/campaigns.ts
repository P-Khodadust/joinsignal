/**
 * Made-up ad campaigns for the sample project. Rates are chances per step.
 * The giveaway shows why clicks mislead: the most clicks, the fewest members who stay.
 */
export const DEMO_CAMPAIGNS = [
  {
    source: "facebook",
    campaign: "giveaway-week",
    dailyVisits: 46,
    clickRate: 0.62,
    joinRate: 0.31,
    leaveRate: 0.71,
  },
  {
    source: "instagram",
    campaign: "reels-cheap-flights",
    dailyVisits: 38,
    clickRate: 0.44,
    joinRate: 0.72,
    leaveRate: 0.18,
  },
  {
    source: "facebook",
    campaign: "lookalike-members",
    dailyVisits: 27,
    clickRate: 0.49,
    joinRate: 0.81,
    leaveRate: 0.11,
  },
  {
    source: "instagram",
    campaign: "stories-weekend-trips",
    dailyVisits: 21,
    clickRate: 0.37,
    joinRate: 0.64,
    leaveRate: 0.24,
  },
  {
    source: "facebook",
    campaign: "retargeting-site-visitors",
    dailyVisits: 9,
    clickRate: 0.58,
    joinRate: 0.86,
    leaveRate: 0.07,
  },
] as const;

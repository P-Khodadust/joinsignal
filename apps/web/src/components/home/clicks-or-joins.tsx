"use client";

import { MotionConfig, motion } from "motion/react";
import { useEffect, useState } from "react";
import { segmentedGroup, segmentedItem } from "@/components/segmented";

// 30 days of the sample project.
const campaigns = [
  { name: "giveaway-week", clicks: 721, joins: 211 },
  { name: "reels-cheap-flights", clicks: 418, joins: 293 },
  { name: "lookalike-members", clicks: 332, joins: 269 },
  { name: "stories-weekend-trips", clicks: 197, joins: 131 },
  { name: "retargeting-site-visitors", clicks: 143, joins: 123 },
];
const MOST_CLICKS = 721;

const measures = {
  clicks: {
    label: "Count clicks",
    finding: "Count clicks, and the giveaway looks like your best ad.",
  },
  joins: {
    label: "Count joins",
    finding:
      "Count joins, and the giveaway drops to third. 7 in 10 of its clicks never became members.",
  },
} as const;
type Measure = keyof typeof measures;

/** The whole idea in one switch: the best ad changes when you count people instead of clicks. */
export function ClicksOrJoins() {
  const [measure, setMeasure] = useState<Measure>("clicks");
  const [isTouched, setIsTouched] = useState(false);
  const ranked = campaigns.toSorted((a, b) => b[measure] - a[measure]);

  // Plays once by itself, unless the visitor is already using it.
  useEffect(() => {
    if (isTouched) return;
    const timer = setTimeout(() => setMeasure("joins"), 1800);
    return () => clearTimeout(timer);
  }, [isTouched]);

  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}>
      <figure className="rounded-xl border bg-card p-4 sm:p-6">
        <div role="group" aria-label="What to count" className={segmentedGroup}>
          {(Object.keys(measures) as Measure[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={measure === key}
              className={segmentedItem}
              onClick={() => {
                setIsTouched(true);
                setMeasure(key);
              }}
            >
              {measures[key].label}
            </button>
          ))}
        </div>
        <ol className="mt-5 grid gap-3.5">
          {ranked.map(({ name, clicks, joins }) => (
            <motion.li layout="position" key={name}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate">{name}</span>
                <span>
                  <b className="font-heading text-lg font-semibold">
                    {measure === "clicks" ? clicks : joins}
                  </b>{" "}
                  <span className="text-xs text-muted-foreground">{measure}</span>
                </span>
              </div>
              <div className="relative mt-1 h-4 rounded-sm bg-muted" aria-hidden="true">
                <div
                  className="absolute inset-y-0 left-0 rounded-sm bg-unconfirmed"
                  style={{ width: `${(clicks / MOST_CLICKS) * 100}%` }}
                />
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-sm bg-confirmed"
                  initial={false}
                  animate={{
                    width: measure === "joins" ? `${(joins / MOST_CLICKS) * 100}%` : "0%",
                  }}
                />
              </div>
            </motion.li>
          ))}
        </ol>
        <figcaption className="mt-5 grid gap-1 border-t pt-4 text-sm">
          {/* Both take up space, so the figure keeps its height when they swap. */}
          <span className="grid *:[grid-area:1/1]">
            {(Object.keys(measures) as Measure[]).map((key) => (
              <span key={key} className={measure === key ? undefined : "invisible"}>
                {measures[key].finding}
              </span>
            ))}
          </span>
          <span className="text-xs text-muted-foreground">Sample data for a made-up channel.</span>
        </figcaption>
      </figure>
    </MotionConfig>
  );
}

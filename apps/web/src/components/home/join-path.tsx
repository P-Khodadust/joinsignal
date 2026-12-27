"use client";

import { cn } from "cn";
import { CircleCheck, Eye, MousePointerClick, UserCheck } from "lucide-react";
import { useRef, type RefObject } from "react";
import { AnimatedBeam } from "@/components/ui/animated-beam";

const stops = [
  {
    time: "12:59:17",
    title: "Someone visits from an ad",
    text: "The snippet notes the campaign and Meta's click ID.",
    icon: Eye,
    isConfirmed: false,
  },
  {
    time: "13:00:13",
    title: "They click the join button",
    text: "Your bot creates an invite link for this one person.",
    icon: MousePointerClick,
    isConfirmed: false,
  },
  {
    time: "13:00:51",
    title: "They join the channel",
    text: "Telegram tells the bot which link was used. Now it's real.",
    icon: UserCheck,
    isConfirmed: true,
  },
  {
    time: "13:00:52",
    title: "Meta gets the join",
    text: "Matched to the ad click. If Meta doesn't answer, JoinSignal tries again.",
    icon: CircleCheck,
    isConfirmed: true,
  },
];

/** Grey until the person is in the channel, green from there on. */
export function JoinPath() {
  const container = useRef<HTMLDivElement>(null);
  const visit = useRef<HTMLSpanElement>(null);
  const click = useRef<HTMLSpanElement>(null);
  const join = useRef<HTMLSpanElement>(null);
  const report = useRef<HTMLSpanElement>(null);
  const refs = [visit, click, join, report];

  return (
    <div ref={container} className="relative mt-10">
      <ol className="grid gap-9 md:grid-cols-4 md:gap-8">
        {stops.map(({ time, title, text, icon: Icon, isConfirmed }, index) => (
          <li key={title} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4 md:block">
            <span
              ref={refs[index]}
              className={cn(
                "relative z-10 flex size-12 items-center justify-center rounded-full border bg-card",
                isConfirmed ? "border-confirmed text-confirmed" : "border-input text-unconfirmed",
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div className="md:mt-5">
              <p className="text-sm text-muted-foreground tabular-nums">{time}</p>
              <h3 className="mt-0.5 text-lg">{title}</h3>
              <p className="mt-1 text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <Beam container={container} from={visit} to={click} color="var(--unconfirmed)" delay={0} />
      <Beam container={container} from={click} to={join} color="var(--confirmed)" delay={0.8} />
      <Beam container={container} from={join} to={report} color="var(--confirmed)" delay={1.6} />
    </div>
  );
}

type Target = RefObject<HTMLElement | null>;

function Beam({
  container,
  from,
  to,
  color,
  delay,
}: {
  container: Target;
  from: Target;
  to: Target;
  color: string;
  delay: number;
}) {
  return (
    <AnimatedBeam
      containerRef={container}
      fromRef={from}
      toRef={to}
      pathColor="var(--input)"
      pathOpacity={0.4}
      gradientStartColor={color}
      gradientStopColor={color}
      duration={2.4}
      delay={delay}
      repeatDelay={2.4}
    />
  );
}

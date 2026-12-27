import { DEMO_PROJECT_ID } from "@joinsignal/contract";
import Link from "next/link";
import { ClicksOrJoins } from "@/components/home/clicks-or-joins";
import { JoinPath } from "@/components/home/join-path";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";

const demo = `/projects/${DEMO_PROJECT_ID}`;

const steps = [
  {
    title: "Connect a bot",
    text: "Make one with Telegram's BotFather, paste its token and let it invite people to your channel.",
  },
  {
    title: "Add one line to your website",
    text: "Paste the snippet and use your join link for the button. Without a website, use the ready-made page.",
  },
  {
    title: "Connect your pixel",
    text: "Paste the pixel ID and an access token, then send a test event to see that Meta accepts it.",
  },
];

const answers = [
  {
    question: "What if JoinSignal is down?",
    answer:
      "The button still opens your channel, because it is a normal channel link. That one join just isn't counted.",
  },
  {
    question: "What if someone finds the channel another way?",
    answer: "You see how many people did, but no campaign gets credit for them.",
  },
  {
    question: "What if people leave again?",
    answer:
      "Each campaign shows how many of its members are still there after 7 days, so a cheap crowd can't pass for a good one.",
  },
  {
    question: "What is stored about visitors?",
    answer:
      "Page, campaign, click IDs, IP address and browser type. Telegram IDs are scrambled. You choose after how many days the identifying details are erased.",
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8">
      <header className="flex items-center justify-between gap-4 py-4">
        <Logo />
        <nav aria-label="Main" className="flex items-center gap-2">
          <Link
            href={demo}
            className={buttonVariants({ variant: "ghost", className: "max-sm:hidden" })}
          >
            Live demo
          </Link>
          <Link href="/sign-in" className={buttonVariants({ variant: "outline" })}>
            Sign in
          </Link>
        </nav>
      </header>

      <main>
        <section className="grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
          <div>
            <h1 className="text-3xl tracking-tight sm:text-4xl">
              Tell Meta who really joined your Telegram channel
            </h1>
            <p className="mt-5 max-w-prose text-lg text-muted-foreground">
              Most channels report a click on the join button as a result. JoinSignal waits until
              the person is in the channel, then reports that join to the ad that brought them.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/sign-up" className={buttonVariants({ size: "lg" })}>
                Create an account
              </Link>
              <Link href={demo} className={buttonVariants({ size: "lg", variant: "outline" })}>
                Open the live demo
              </Link>
            </div>
          </div>
          <ClicksOrJoins />
        </section>

        <section aria-labelledby="path" className="border-t py-14 sm:py-20">
          <h2 id="path" className="max-w-xl text-2xl">
            One join, followed from the ad to Meta
          </h2>
          <JoinPath />
        </section>

        <section
          aria-labelledby="setup"
          className="grid gap-8 border-t py-14 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
        >
          <h2 id="setup" className="text-2xl">
            Set up in three steps
          </h2>
          <ol className="grid gap-7">
            {steps.map(({ title, text }, index) => (
              <li key={title} className="grid grid-cols-[2.5rem_minmax(0,1fr)]">
                <span className="font-heading text-xl font-semibold" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-lg">{title}</h3>
                  <p className="mt-1 max-w-prose text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="answers"
          className="grid gap-8 border-t py-14 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
        >
          <h2 id="answers" className="text-2xl">
            Before you trust it with a budget
          </h2>
          <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
            {answers.map(({ question, answer }) => (
              <div key={question}>
                <dt className="font-heading text-lg font-semibold">{question}</dt>
                <dd className="mt-1 text-muted-foreground">{answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t py-6 text-sm text-muted-foreground">
        <p>JoinSignal isn&apos;t affiliated with Meta or Telegram.</p>
        <Link href={demo} className="font-medium text-foreground underline underline-offset-4">
          Open the live demo
        </Link>
      </footer>
    </div>
  );
}

import { DEMO_PROJECT_ID } from "@joinsignal/contract";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/api";
import { AuthForm } from "./auth-form";
import { Logo } from "./logo";

const linkStyle = "font-medium text-foreground underline underline-offset-4";

export async function AuthPage({ isNew }: { isNew: boolean }) {
  if (await getSession()) redirect("/projects");

  return (
    <main className="mx-auto grid max-w-sm gap-6 px-4 py-10 sm:py-20">
      <Logo />
      <h1 className="text-2xl">{isNew ? "Create your account" : "Sign in"}</h1>
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <AuthForm isNew={isNew} />
      </div>
      <div className="grid gap-2 text-sm text-muted-foreground">
        <p>
          {isNew ? "Already have an account? " : "New here? "}
          <Link href={isNew ? "/sign-in" : "/sign-up"} className={linkStyle}>
            {isNew ? "Sign in" : "Create an account"}
          </Link>
        </p>
        <p>
          Just looking?{" "}
          <Link href={`/projects/${DEMO_PROJECT_ID}`} className={linkStyle}>
            Open the live demo
          </Link>
        </p>
      </div>
    </main>
  );
}

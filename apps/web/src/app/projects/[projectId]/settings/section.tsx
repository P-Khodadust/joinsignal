/** What a group of settings is about on the left, its fields on the right. */
export function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-x-12 gap-y-5 px-4 py-7 sm:px-8 sm:py-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div className="max-w-prose">
        <h2 className="text-lg">{title}</h2>
        <div className="mt-1 grid justify-items-start gap-3 text-sm text-muted-foreground">
          {description}
        </div>
      </div>
      <div className="grid max-w-2xl min-w-0 gap-8">{children}</div>
    </section>
  );
}

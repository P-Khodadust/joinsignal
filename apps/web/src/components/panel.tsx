import { cn } from "cn";

/** The white box everything in the dashboard sits in. */
export function Panel({
  title,
  description,
  action,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"section">, "title"> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section
      className={cn("min-w-0 rounded-xl border bg-card px-4 py-5 sm:px-6", className)}
      {...props}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <h2 className="text-lg">{title}</h2>
        {action}
      </div>
      {description && (
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">{description}</p>
      )}
      {children}
    </section>
  );
}

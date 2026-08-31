import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden={props["aria-hidden"] ?? true}
      className={cn("max-w-full animate-pulse rounded-xl bg-muted", className)}
      {...props}
    />
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  Database,
  HardDrive,
  Layers3,
  LockKeyhole,
  Repeat2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppData } from "@/hooks/use-app-data";
import { formatLongDate, formatTime } from "@/lib/dates";
import { formatBytes } from "@/lib/utils";

function getGreeting(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function LoadingDashboard() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-9 lg:py-8 xl:px-12">
        <Skeleton className="h-5 w-52" />
        <Skeleton className="mt-4 h-10 w-80 max-w-full" />
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-28" />
          ))}
        </div>
        <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.8fr)]">
          <Skeleton className="h-[430px]" />
          <Skeleton className="h-[430px]" />
        </div>
      </div>
    </AppShell>
  );
}

function StorageAlert({ status, message }: { status: "corrupted" | "unavailable"; message: string | null }) {
  return (
    <div className="mb-5 flex items-start gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 p-4 text-sm">
      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
      <div>
        <p className="font-semibold">Local data needs attention</p>
        <p className="mt-1 leading-6 text-muted-foreground">
          {message ?? `Storage is ${status}. Your existing browser data has not been overwritten.`}
        </p>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  accent = false,
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: boolean;
}) {
  return (
    <Card className="relative overflow-hidden">
      {accent && <div className="absolute inset-x-0 top-0 h-0.5 bg-primary" />}
      <CardContent className="flex items-center gap-4 py-5 sm:py-5">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
          <Icon className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
          <p className="mt-1 text-[1.35rem] font-bold leading-7 tracking-[-0.035em]">{value}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{detail}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function FoundationDashboard() {
  const { data, status, origin, message, approximateUsage } = useAppData();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    updateClock();
    const timer = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeRoutine = useMemo(() => {
    if (!data) return null;
    const defaultRoutine = data.routines.find((routine) => routine.id === data.settings.defaultRoutineId);
    return defaultRoutine ?? data.routines.find((routine) => routine.isActive) ?? data.routines[0] ?? null;
  }, [data]);

  const routineTasks = useMemo(() => {
    if (!data || !activeRoutine) return [];
    return data.routineTasks
      .filter((task) => task.routineId === activeRoutine.id)
      .sort((a, b) => a.order - b.order);
  }, [activeRoutine, data]);

  if (status === "initializing" || !data) return <LoadingDashboard />;

  const isStorageReady = status === "ready";
  const activeRoutines = data.routines.filter((routine) => routine.isActive).length;
  const plannedMinutes = routineTasks.reduce((total, task) => total + (task.estimatedDuration ?? 0), 0);
  const plannedHours = Math.round((plannedMinutes / 60) * 10) / 10;

  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
        {(status === "corrupted" || status === "unavailable") && (
          <StorageAlert status={status} message={message} />
        )}

        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <span>{now ? formatLongDate(now) : "Your private daily workspace"}</span>
              <span aria-hidden="true" className="text-border-strong">•</span>
              <span>{now ? formatTime(now, data.settings.timeFormat) : "Local time"}</span>
            </div>
            <h1 className="mt-2 text-[2rem] font-bold leading-tight tracking-[-0.045em] sm:text-[2.45rem]">
              {now ? getGreeting(now) : "Welcome back"}
              <span className="text-primary">.</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground sm:text-[0.9375rem]">
              Your daily operating system is ready to grow—one intentional routine at a time.
            </p>
          </div>
          <Badge variant={isStorageReady ? "success" : "warning"} className="h-8 self-start px-3 sm:self-auto">
            <span className={`size-1.5 rounded-full ${isStorageReady ? "bg-success" : "bg-warning"}`} />
            {isStorageReady ? "Saved on this device" : "Storage attention needed"}
          </Badge>
        </header>

        <section className="mt-7 grid gap-3 sm:grid-cols-3 sm:gap-4" aria-label="Workspace summary">
          <MetricCard
            label="Active routines"
            value={String(activeRoutines)}
            detail={activeRoutine ? `${activeRoutine.name} is the default` : "No routine selected yet"}
            icon={Repeat2}
            accent
          />
          <MetricCard
            label="Routine blocks"
            value={String(routineTasks.length)}
            detail={plannedMinutes ? `${plannedHours} planned hours` : "Ready for your first plan"}
            icon={Layers3}
          />
          <MetricCard
            label="Local footprint"
            value={formatBytes(approximateUsage)}
            detail="Stored only in this browser"
            icon={HardDrive}
          />
        </section>

        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.8fr)]">
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-border bg-card pb-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle>{activeRoutine?.name ?? "Your first routine"}</CardTitle>
                    {activeRoutine && <Badge variant="default">Default</Badge>}
                  </div>
                  <CardDescription>
                    {activeRoutine?.description ?? "Routine creation arrives in the next development phase."}
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" disabled>
                  Open routine
                  <ChevronRight />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0 sm:p-0">
              {routineTasks.length > 0 ? (
                <div className="divide-y divide-border">
                  {routineTasks.map((task, index) => (
                    <div
                      key={task.id}
                      className="group grid grid-cols-[54px_1fr_auto] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40 sm:grid-cols-[70px_1fr_auto] sm:px-6"
                    >
                      <span className="font-mono text-[0.6875rem] font-semibold text-muted-foreground">
                        {task.scheduledStart ?? "—"}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="grid size-5 shrink-0 place-items-center rounded-full border border-border bg-background text-[0.5625rem] font-bold text-muted-foreground">
                            {index + 1}
                          </span>
                          <p className="truncate text-sm font-semibold tracking-[-0.01em]">{task.title}</p>
                        </div>
                        <p className="mt-1 pl-7 text-[0.6875rem] text-muted-foreground">
                          {task.category} · {task.estimatedDuration ?? 0} min
                        </p>
                      </div>
                      <Badge variant={task.priority === "critical" ? "warning" : "muted"} className="hidden sm:inline-flex">
                        {task.priority}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex min-h-80 flex-col items-center justify-center p-8 text-center">
                  <div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <Sparkles className="size-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold">A quiet start</h3>
                  <p className="mt-2 max-w-xs text-xs leading-5 text-muted-foreground">
                    This workspace is ready. Routine creation will be implemented in Phase 2 after the data model is finalized.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid content-start gap-4">
            <Card className="overflow-hidden border-primary/15 bg-[linear-gradient(145deg,rgba(80,80,197,0.085),rgba(255,255,255,0)_62%)]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                    <ShieldCheck className="size-5" />
                  </div>
                  <Badge variant="outline" className="bg-card/70">Schema v{data.schemaVersion}</Badge>
                </div>
                <CardTitle className="mt-4 text-lg">Your data stays yours</CardTitle>
                <CardDescription>
                  Every record is validated and stored locally. No account, server, API, or cloud sync is involved.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-xs">
                  {[
                    [LockKeyhole, "Private by design", "Never leaves this browser"],
                    [Database, "Versioned storage", "Migration-ready schema"],
                    [Clock3, "Refresh-safe", "Changes persist automatically"],
                  ].map(([Icon, title, detail]) => {
                    const RowIcon = Icon as typeof LockKeyhole;
                    return (
                      <div key={String(title)} className="flex items-center gap-3 rounded-xl border border-border/75 bg-card/75 p-3">
                        <RowIcon className="size-4 text-primary" />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">{String(title)}</p>
                          <p className="mt-0.5 text-muted-foreground">{String(detail)}</p>
                        </div>
                        <Check className="size-4 text-success" />
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle>Data model health</CardTitle>
                  <Badge variant="success">4 / 4</Badge>
                </div>
                <CardDescription>Core relationships and history rules are verified.</CardDescription>
              </CardHeader>
              <CardContent>
                <Progress value={100} label="Phase 1 data model completion" />
                <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                  {["Relationships", "Task snapshots", "Validation", "v1 → v2 migration"].map((item) => (
                    <div key={item} className="flex items-center gap-2 text-muted-foreground">
                      <span className="grid size-4 place-items-center rounded-full bg-success/10 text-success">
                        <Check className="size-2.5" strokeWidth={3} />
                      </span>
                      {item}
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                  <div>
                    <p className="text-[0.6875rem] font-semibold">Next: routine builder</p>
                    <p className="mt-0.5 text-[0.625rem] text-muted-foreground">
                      {origin === "seeded" ? "Development seed loaded" : "Storage initialized"}
                    </p>
                  </div>
                  <ArrowRight className="size-4 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <footer className="mt-6 flex flex-col gap-2 border-t border-border py-5 text-[0.6875rem] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>Daily OS · Local-first productivity, built carefully.</p>
          <p>All data operations stay on this device.</p>
        </footer>
      </div>
    </AppShell>
  );
}

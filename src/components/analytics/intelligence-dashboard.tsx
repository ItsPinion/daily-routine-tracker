"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  Database,
  Info,
  Lightbulb,
  ListChecks,
  LockKeyhole,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppData } from "@/hooks/use-app-data";
import { formatDateKey } from "@/lib/dates";
import {
  calculateRoutineIntelligence,
  INTELLIGENCE_THRESHOLDS,
  type IntelligenceInsight,
  type IntelligenceKind,
} from "@/lib/intelligence";
import { cn } from "@/lib/utils";

const PRESENTATION = {
  recorded_fact: {
    label: "Recorded fact",
    Icon: Database,
    accent: "bg-muted text-muted-foreground",
    border: "border-border",
  },
  calculated_metric: {
    label: "Calculated metric",
    Icon: BarChart3,
    accent: "bg-primary/10 text-primary",
    border: "border-primary/15",
  },
  statistical_pattern: {
    label: "Statistical pattern",
    Icon: TrendingUp,
    accent: "bg-success/10 text-success",
    border: "border-success/20",
  },
  suggestion: {
    label: "Suggestion",
    Icon: Lightbulb,
    accent: "bg-warning/10 text-warning-foreground",
    border: "border-warning/25",
  },
} satisfies Record<IntelligenceKind, object>;

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return <Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-4" /></span><div><p className="text-[0.625rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">{label}</p><p className="mt-1 text-xl font-bold tracking-[-0.035em]">{value}</p><p className="mt-0.5 text-[0.6875rem] text-muted-foreground">{detail}</p></div></CardContent></Card>;
}

function InsightCard({ insight }: { insight: IntelligenceInsight }) {
  const presentation = PRESENTATION[insight.kind] as {
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    accent: string;
    border: string;
  };
  const Icon = presentation.Icon;
  return (
    <div className={cn("rounded-2xl border bg-card p-4", presentation.border)}>
      <div className="flex items-start gap-3">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", presentation.accent)}><Icon className="size-4" /></span>
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Badge variant="outline">{presentation.label}</Badge><span className="text-[0.625rem] font-semibold text-muted-foreground">n={insight.sampleSize}</span></div><h3 className="mt-2 text-sm font-semibold leading-5">{insight.title}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{insight.detail}</p><p className="mt-2 border-t border-border pt-2 text-[0.625rem] leading-4 text-muted-foreground"><strong className="font-semibold text-foreground">Evidence:</strong> {insight.evidence}</p></div>
      </div>
    </div>
  );
}

function InsightSection({
  title,
  description,
  items,
  kind,
}: {
  title: string;
  description: string;
  items: IntelligenceInsight[];
  kind: IntelligenceKind;
}) {
  const presentation = PRESENTATION[kind] as {
    Icon: React.ComponentType<{ className?: string }>;
    accent: string;
  };
  const Icon = presentation.Icon;
  return (
    <Card>
      <CardHeader><div className="flex items-start gap-3"><span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", presentation.accent)}><Icon className="size-5" /></span><div><CardTitle>{title}</CardTitle><CardDescription>{description}</CardDescription></div></div></CardHeader>
      <CardContent>{items.length ? <div className="grid gap-3 md:grid-cols-2">{items.map((item) => <InsightCard key={item.id} insight={item} />)}</div> : <div className="rounded-xl bg-muted/35 p-5 text-center"><p className="text-sm font-semibold">Not enough evidence yet</p><p className="mt-1 text-xs text-muted-foreground">Keep executing daily plans; this section will appear only after its thresholds are met.</p></div>}</CardContent>
    </Card>
  );
}

function ReadinessRow({ label, value, target, detail }: { label: string; value: number; target: number; detail: string }) {
  const percentage = Math.min(100, Math.round((value / target) * 100));
  return <div><div className="flex items-center justify-between gap-3 text-xs"><span className="font-semibold">{label}</span><span className="text-muted-foreground">{value} / {target}</span></div><Progress value={percentage} className="mt-2 h-1.5" /><p className="mt-1.5 text-[0.625rem] leading-4 text-muted-foreground">{detail}</p></div>;
}

function IntelligenceLoading() {
  return <AppShell><div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-9 xl:px-12"><Skeleton className="h-5 w-32" /><Skeleton className="mt-3 h-11 w-80" /><div className="mt-7 grid gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-24" />)}</div><div className="mt-4 grid gap-4 xl:grid-cols-2"><Skeleton className="h-[350px]" /><Skeleton className="h-[350px]" /></div></div></AppShell>;
}

export function IntelligenceDashboard() {
  const { data, status } = useAppData();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    updateClock();
    const timer = window.setInterval(updateClock, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const intelligence = useMemo(
    () => data && now ? calculateRoutineIntelligence(data, now) : null,
    [data, now],
  );

  if (!data || !now || !intelligence || status === "initializing") {
    return <IntelligenceLoading />;
  }

  const { readiness } = intelligence;
  const totalInsights = intelligence.facts.length + intelligence.metrics.length + intelligence.patterns.length + intelligence.suggestions.length;
  const scheduleReadiness = Math.min(readiness.bestWindowSample, readiness.postponements * 2);
  const workloadReadiness = Math.min(readiness.lighterDaySample, readiness.fullerDaySample);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"><div><Badge variant="outline" className="mb-3"><BrainCircuit className="size-3" />Routine intelligence</Badge><h1 className="text-[2rem] font-bold leading-tight tracking-[-0.045em] sm:text-[2.45rem]">Learn from repetition<span className="text-primary">.</span></h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[0.9375rem]">Historical execution reveals recurring productivity patterns, realistic task durations, missed work, and schedule adjustments.</p></div><div className="rounded-2xl border border-border bg-card px-4 py-3 text-right shadow-card"><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">History range</p><p className="mt-1 text-sm font-semibold">{intelligence.dateRange ? `${formatDateKey(intelligence.dateRange.first, { month: "short", day: "numeric" })} – ${formatDateKey(intelligence.dateRange.last, { month: "short", day: "numeric", year: "numeric" })}` : "No recorded plans"}</p></div></header>

        <section className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><MetricCard label="Recorded days" value={String(readiness.recordedDays)} detail={`${readiness.totalTaskInstances} task instances`} icon={CalendarClock} /><MetricCard label="Timed completions" value={String(readiness.timedCompletions)} detail="Planned + actual duration" icon={CheckCircle2} /><MetricCard label="Postponements" value={String(readiness.postponements)} detail="Recorded schedule changes" icon={ListChecks} /><MetricCard label="Available insights" value={String(totalInsights)} detail={`${intelligence.patterns.length} statistical patterns`} icon={Sparkles} /></section>

        {readiness.recordedDays === 0 ? (
          <Card className="mt-5 flex min-h-[420px] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,rgba(80,80,197,0.1),transparent_50%)]"><div className="max-w-md p-8 text-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><BrainCircuit className="size-6" /></span><h2 className="mt-5 text-xl font-bold">Patterns need repetition</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Generate and execute daily plans. Recorded facts appear first; statistical patterns wait for enough repeated observations.</p></div></Card>
        ) : (
          <>
            <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)]">
              <InsightSection title="Recorded facts" description="Direct values from persisted records; no aggregation beyond counting or summing." items={intelligence.facts} kind="recorded_fact" />
              <Card><CardHeader><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><TrendingUp className="size-5" /></span><div><CardTitle>Pattern readiness</CardTitle><CardDescription>Progress toward minimum evidence thresholds.</CardDescription></div></div></CardHeader><CardContent className="space-y-5"><ReadinessRow label="Repeated task duration" value={readiness.bestDurationSample} target={INTELLIGENCE_THRESHOLDS.durationPattern} detail="Five completed timed instances are required before calling duration deviation a pattern." /><ReadinessRow label="Schedule window" value={scheduleReadiness} target={INTELLIGENCE_THRESHOLDS.scheduleWindow} detail="Needs eight tasks in one window and at least four postponements." /><ReadinessRow label="Workload comparison" value={workloadReadiness} target={INTELLIGENCE_THRESHOLDS.workloadGroup} detail="Needs four lighter and four fuller recorded days." /></CardContent></Card>
            </div>

            <div className="mt-4 grid gap-4"><InsightSection title="Calculated metrics" description="Deterministic averages from repeated records. A metric is not yet a statistical pattern." items={intelligence.metrics} kind="calculated_metric" /><InsightSection title="Statistical patterns" description="Shown only after sample size and meaningful-difference thresholds are met." items={intelligence.patterns} kind="statistical_pattern" /><InsightSection title="Suggestions" description="Conservative next experiments derived only from qualifying patterns." items={intelligence.suggestions} kind="suggestion" /></div>

            <Card className="mt-4"><CardContent className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-success/10 text-success"><LockKeyhole className="size-5" /></span><div className="flex-1"><p className="text-sm font-semibold">Calculated privately on this device</p><p className="mt-1 text-xs leading-5 text-muted-foreground">All analysis runs locally with deterministic statistical rules. No AI API or network request is used, and correlations are not treated as causes.</p></div><div className="flex items-center gap-2 text-[0.625rem] text-muted-foreground"><Info className="size-3.5" />Thresholds are fixed and documented in code</div></CardContent></Card>
          </>
        )}
      </div>
    </AppShell>
  );
}

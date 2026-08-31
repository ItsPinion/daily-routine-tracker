import {
  CalendarClock,
  CheckCircle2,
  CircleDot,
  PauseCircle,
  PlayCircle,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  minutesToTime,
  type DailyTimelineModel,
  type TimelineEntry,
} from "@/lib/timeline";

const PIXELS_PER_MINUTE = 1.02;

function blockPosition(start: number, end: number | null, timelineStart: number) {
  return {
    top: `${(start - timelineStart) * PIXELS_PER_MINUTE}px`,
    height: `${Math.max(((end ?? start + 30) - start) * PIXELS_PER_MINUTE, 34)}px`,
  };
}

function TimelineStatusIcon({ entry }: { entry: TimelineEntry }) {
  const className = "size-3 shrink-0";
  if (entry.instance.status === "completed") return <CheckCircle2 className={className} />;
  if (entry.instance.status === "in_progress") return <PlayCircle className={className} />;
  if (entry.instance.status === "paused") return <PauseCircle className={className} />;
  if (entry.instance.status === "partially_completed") return <CircleDot className={className} />;
  if (["missed", "skipped", "rescheduled"].includes(entry.instance.status)) {
    return <XCircle className={className} />;
  }
  return <CalendarClock className={className} />;
}

function actualBlockStyle(entry: TimelineEntry) {
  if (entry.actualKind === "adjusted") {
    return "border-amber-400/60 border-dashed bg-amber-50 text-amber-900";
  }
  if (entry.actualKind === "status") {
    return entry.instance.status === "missed"
      ? "border-destructive/25 bg-destructive/8 text-destructive"
      : "border-border-strong bg-muted text-muted-foreground";
  }
  if (entry.instance.status === "completed") {
    return "border-success/20 bg-success text-success-foreground";
  }
  if (entry.instance.status === "in_progress") {
    return "border-primary/20 bg-primary text-primary-foreground shadow-[0_6px_18px_rgba(80,80,197,0.2)]";
  }
  if (entry.instance.status === "partially_completed" || entry.instance.status === "paused") {
    return "border-warning/25 bg-warning/12 text-warning-foreground";
  }
  return "border-primary/20 bg-primary/10 text-primary";
}

function PlannedBlock({ entry, timelineStart }: { entry: TimelineEntry; timelineStart: number }) {
  if (entry.plannedStart === null) return null;
  const style = blockPosition(entry.plannedStart, entry.plannedEnd, timelineStart);

  return (
    <div
      className="absolute inset-x-2 overflow-hidden rounded-xl border border-primary/20 border-l-[3px] border-l-primary bg-card px-2.5 py-2 shadow-sm"
      style={style}
      title={`${entry.instance.snapshot.title}: planned ${minutesToTime(entry.plannedStart)}–${minutesToTime(entry.plannedEnd)}`}
    >
      <p className="truncate text-[0.6875rem] font-bold">{entry.instance.snapshot.title}</p>
      <p className="mt-0.5 truncate font-mono text-[0.5625rem] text-muted-foreground">
        {minutesToTime(entry.plannedStart)}–{minutesToTime(entry.plannedEnd)}
      </p>
    </div>
  );
}

function ActualBlock({ entry, timelineStart }: { entry: TimelineEntry; timelineStart: number }) {
  if (entry.actualKind === "none") return null;
  const start =
    entry.actualKind === "recorded"
      ? entry.actualStart
      : entry.effectiveStart ?? entry.plannedStart;
  if (start === null) return null;
  const end =
    entry.actualKind === "recorded"
      ? entry.actualEnd
      : entry.actualKind === "adjusted"
        ? entry.effectiveEnd
        : start + 28;
  const style = blockPosition(start, end, timelineStart);

  return (
    <div
      className={cn(
        "absolute inset-x-2 overflow-hidden rounded-xl border px-2.5 py-2",
        actualBlockStyle(entry),
      )}
      style={style}
      title={`${entry.instance.snapshot.title}: ${entry.actualLabel}`}
    >
      <div className="flex items-center gap-1.5">
        <TimelineStatusIcon entry={entry} />
        <p className="truncate text-[0.6875rem] font-bold">{entry.instance.snapshot.title}</p>
        {entry.instance.status === "in_progress" && (
          <span className="ml-auto size-1.5 shrink-0 animate-pulse rounded-full bg-white" />
        )}
      </div>
      <p className="mt-0.5 truncate text-[0.5625rem] opacity-75">{entry.actualLabel}</p>
    </div>
  );
}

export function TimelineChart({ model }: { model: DailyTimelineModel }) {
  const height = (model.endMinute - model.startMinute) * PIXELS_PER_MINUTE;
  const hours: number[] = [];
  for (let minute = model.startMinute; minute <= model.endMinute; minute += 60) {
    hours.push(minute);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4 text-[0.6875rem] text-muted-foreground">
        <span className="flex items-center gap-2"><span className="size-3 rounded border border-primary/30 border-l-2 border-l-primary bg-card" />Original plan</span>
        <span className="flex items-center gap-2"><span className="size-3 rounded bg-success" />Recorded execution</span>
        <span className="flex items-center gap-2"><span className="size-3 rounded border border-dashed border-amber-500 bg-amber-50" />Adjusted schedule</span>
        <span className="flex items-center gap-2"><span className="size-3 rounded bg-muted" />Outcome marker</span>
      </div>

      <div className="grid grid-cols-[48px_minmax(0,1fr)] sm:grid-cols-[62px_minmax(0,1fr)]">
        <div />
        <div className="grid grid-cols-2 border-b border-border pb-2 text-center text-[0.625rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
          <span>Planned</span>
          <span>Actual / adjusted</span>
        </div>

        <div className="relative" style={{ height }}>
          {hours.map((minute) => (
            <span
              key={minute}
              className="absolute right-2 -translate-y-1/2 font-mono text-[0.5625rem] font-semibold text-muted-foreground"
              style={{ top: (minute - model.startMinute) * PIXELS_PER_MINUTE }}
            >
              {minutesToTime(minute)}
            </span>
          ))}
        </div>

        <div className="relative grid grid-cols-2 overflow-hidden rounded-b-xl border-x border-b border-border bg-muted/[0.18]" style={{ height }}>
          <div className="relative border-r border-border">
            {model.entries.map((entry) => <PlannedBlock key={entry.instance.id} entry={entry} timelineStart={model.startMinute} />)}
          </div>
          <div className="relative">
            {model.entries.map((entry) => <ActualBlock key={entry.instance.id} entry={entry} timelineStart={model.startMinute} />)}
          </div>
          <div className="pointer-events-none absolute inset-0">
            {hours.map((minute) => (
              <div key={minute} className="absolute inset-x-0 border-t border-border/70" style={{ top: (minute - model.startMinute) * PIXELS_PER_MINUTE }} />
            ))}
          </div>
        </div>
      </div>

      {model.unscheduled.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <p className="text-[0.625rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">Flexible tasks</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {model.unscheduled.map((entry) => (
              <Badge key={entry.instance.id} variant="outline">{entry.instance.snapshot.title}</Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import {
  Check,
  Clock3,
  Pause,
  Play,
  Square,
  TimerReset,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useFocusTimer } from "@/hooks/use-focus-timer";

function formatMinutes(minutes: number) {
  if (minutes < 1) return "<1m";
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

export function FocusTimerBar() {
  const { snapshot, pause, resume, stop, complete } = useFocusTimer();
  if (!snapshot) return null;

  const { timer, instance, elapsedLabel, totalActualMinutes } = snapshot;
  const planned = instance.snapshot.estimatedDuration ?? 0;
  const progress = planned > 0
    ? Math.min(100, Math.round((totalActualMinutes / planned) * 100))
    : 0;

  return (
    <aside
      aria-label="Active focus timer"
      className="fixed bottom-[calc(7.25rem+env(safe-area-inset-bottom))] left-3 right-3 z-40 mx-auto max-w-2xl rounded-2xl border border-primary/20 bg-[#202136]/95 p-3 text-white shadow-[0_18px_55px_rgba(25,26,45,0.35)] backdrop-blur-xl lg:bottom-5 lg:left-[268px] lg:right-5"
    >
      <div className="flex items-center gap-3">
        <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-white/80 sm:grid">
          <TimerReset className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold">{instance.snapshot.title}</p>
            <Badge className="border-white/10 bg-white/10 text-white capitalize">
              {timer.status}
            </Badge>
          </div>
          <div className="mt-1 flex items-center gap-3 text-[0.625rem] text-white/55">
            <span>{instance.snapshot.category}</span>
            <span className="inline-flex items-center gap-1"><Clock3 className="size-3" />{formatMinutes(totalActualMinutes)} total</span>
            {planned > 0 && <span>{formatMinutes(planned)} planned</span>}
          </div>
          {planned > 0 && <Progress value={progress} label="Focus time versus planned duration" className="mt-2 h-1 bg-white/10 [&>div]:bg-white" />}
        </div>

        <div className="text-right">
          <p role="timer" aria-label="Focus session elapsed time" className="font-mono text-xl font-bold tabular-nums tracking-[-0.04em] sm:text-2xl">
            {elapsedLabel}
          </p>
          <p className="text-[0.5625rem] font-semibold uppercase tracking-[0.14em] text-white/65">Session</p>
        </div>

        <div className="flex items-center gap-1.5">
          {timer.status === "running" ? (
            <Button variant="ghost" size="icon" onClick={pause} aria-label="Pause focus timer" className="text-white hover:bg-white/10 hover:text-white">
              <Pause />
            </Button>
          ) : (
            <Button variant="ghost" size="icon" onClick={resume} aria-label="Resume focus timer" className="text-white hover:bg-white/10 hover:text-white">
              <Play />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={stop} aria-label="Stop focus timer" className="text-white hover:bg-white/10 hover:text-white">
            <Square />
          </Button>
          <Button size="icon" onClick={complete} aria-label="Complete timed task" className="bg-white text-[#343447] hover:bg-white/90">
            <Check />
          </Button>
        </div>
      </div>
    </aside>
  );
}

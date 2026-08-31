import { Gauge, Info, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DAILY_SCORE_FACTORS } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import type { DailyScoreBreakdown } from "@/types";

export function DailyScoreCard({
  breakdown,
  className,
}: {
  breakdown: DailyScoreBreakdown | null;
  className?: string;
}) {
  const availableKeys = new Set(breakdown?.components.map((component) => component.key) ?? []);
  const unavailable = DAILY_SCORE_FACTORS.filter(
    (factor) => !availableKeys.has(factor.key),
  );

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2"><CardTitle>Daily score</CardTitle><Badge variant="outline">Metric</Badge></div>
            <CardDescription>How closely execution aligned with the available plan signals.</CardDescription>
          </div>
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Gauge className="size-5" /></span>
        </div>
      </CardHeader>
      <CardContent>
        {breakdown ? (
          <>
            <div className="flex items-end justify-between border-b border-border pb-4">
              <div><span className="text-4xl font-bold tracking-[-0.055em]">{breakdown.total}</span><span className="ml-1 text-sm font-semibold text-muted-foreground">/ 100</span></div>
              <Badge variant="default"><Sparkles className="size-3" />{breakdown.components.length} factors</Badge>
            </div>

            <div className="mt-4 space-y-4">
              {breakdown.components.map((component) => (
                <div key={component.key}>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold">{component.label}</span>
                    <span className="font-bold">{Math.round(component.score)} <span className="font-normal text-muted-foreground">· {Math.round(component.weight * 100)}%</span></span>
                  </div>
                  <Progress value={component.score} label={`${component.label} score`} className="mt-2 h-1.5" />
                  <p className="mt-1.5 text-[0.625rem] leading-4 text-muted-foreground">{component.explanation}</p>
                </div>
              ))}
            </div>

            {unavailable.length > 0 && (
              <div className="mt-5 rounded-xl bg-muted/55 p-3">
                <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold"><Info className="size-3.5" />Not scored yet</p>
                <p className="mt-1 text-[0.625rem] leading-4 text-muted-foreground">{unavailable.map((factor) => factor.label).join(", ")}. Their weights are redistributed rather than filled with invented values.</p>
              </div>
            )}

            <p className="mt-4 border-t border-border pt-3 text-[0.625rem] leading-4 text-muted-foreground">This is a planning metric, not a judgment. Weights shown beside each factor are the normalized weights used for this score.</p>
          </>
        ) : (
          <div className="py-7 text-center"><span className="mx-auto grid size-11 place-items-center rounded-2xl bg-muted text-muted-foreground"><Gauge className="size-5" /></span><p className="mt-3 text-sm font-semibold">Waiting for a recorded plan</p><p className="mt-1 text-xs leading-5 text-muted-foreground">A score is created only when task data exists.</p></div>
        )}
      </CardContent>
    </Card>
  );
}

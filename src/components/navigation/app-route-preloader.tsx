"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Layers3 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { APPLICATION_ROUTE_HREFS } from "@/lib/navigation/routes";

const MINIMUM_LOADING_SCREEN_MS = 650;
const PRELOAD_TIMEOUT_MS = 8_000;

function delay(milliseconds: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds));
}

export function AppRoutePreloader({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isProduction = process.env.NODE_ENV === "production";
  const [loadedRoutes, setLoadedRoutes] = useState(isProduction ? 0 : APPLICATION_ROUTE_HREFS.length);
  const [ready, setReady] = useState(!isProduction);

  useEffect(() => {
    if (!isProduction) {
      document.documentElement.dataset.routesReady = "true";
      return;
    }

    let cancelled = false;
    const startedAt = performance.now();

    async function preloadRoute(href: (typeof APPLICATION_ROUTE_HREFS)[number]) {
      try {
        router.prefetch(href);
        await Promise.race([
          fetch(href, {
            cache: "force-cache",
            credentials: "same-origin",
            headers: { "X-Daily-OS-Preload": "route" },
          }),
          delay(PRELOAD_TIMEOUT_MS),
        ]);
      } catch {
        // A previously installed service worker can still provide offline navigation.
      } finally {
        if (!cancelled) setLoadedRoutes((count) => Math.min(APPLICATION_ROUTE_HREFS.length, count + 1));
      }
    }

    async function preloadApplication() {
      await Promise.all(APPLICATION_ROUTE_HREFS.map((href) => preloadRoute(href)));
      const remainingDelay = MINIMUM_LOADING_SCREEN_MS - (performance.now() - startedAt);
      if (remainingDelay > 0) await delay(remainingDelay);
      if (cancelled) return;
      document.documentElement.dataset.routesReady = "true";
      setReady(true);
    }

    void preloadApplication();
    return () => {
      cancelled = true;
    };
  }, [isProduction, router]);

  const percentage = Math.round((loadedRoutes / APPLICATION_ROUTE_HREFS.length) * 100);

  return (
    <>
      {!ready && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Loading all Daily OS pages"
          className="fixed inset-0 z-[200] grid place-items-center bg-background px-6 text-foreground"
        >
          <div className="w-full max-w-sm text-center">
            <div className="mx-auto grid size-16 place-items-center rounded-[1.35rem] bg-primary text-primary-foreground shadow-[0_16px_45px_rgba(80,80,197,0.28)]">
              <CheckCircle2 aria-hidden="true" className="size-8" strokeWidth={2.4} />
            </div>
            <p className="mt-6 text-xl font-bold tracking-[-0.03em]">Preparing your workspace</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Loading every page now for instant camera-rail switching.
            </p>
            <Progress value={percentage} label="Application pages loaded" className="mt-6 h-2.5" />
            <div className="mt-3 flex items-center justify-between text-[0.6875rem] font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Layers3 aria-hidden="true" className="size-3.5" />
                {loadedRoutes} of {APPLICATION_ROUTE_HREFS.length} pages
              </span>
              <span className="tabular-nums">{percentage}%</span>
            </div>
          </div>
        </div>
      )}
      <div aria-busy={!ready} aria-hidden={!ready || undefined}>
        {children}
      </div>
    </>
  );
}

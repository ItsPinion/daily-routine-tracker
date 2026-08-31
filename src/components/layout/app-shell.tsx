/* Native anchors remain as service-worker-backed offline fallbacks; online clicks use client routing. */
"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  DatabaseBackup,
  FlaskConical,
  FolderKanban,
  Goal,
  LayoutDashboard,
  ListChecks,
  Repeat2,
  Settings2,
  Sparkles,
} from "lucide-react";
import { FocusTimerBar } from "@/components/tasks/focus-timer-bar";
import { Badge } from "@/components/ui/badge";
import { useAppData } from "@/hooks/use-app-data";
import { usePwa } from "@/hooks/use-pwa";
import { cn } from "@/lib/utils";

interface NavigationItem {
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  href?: string;
}

const primaryNavigation: NavigationItem[] = [
  { label: "Today", icon: LayoutDashboard, href: "/" },
  { label: "Routines", icon: Repeat2, href: "/routines" },
  { label: "Timeline", icon: ListChecks, href: "/timeline" },
  { label: "Analytics", icon: BarChart3, href: "/analytics" },
  { label: "Insights", icon: BrainCircuit, href: "/insights" },
];

const planningNavigation: NavigationItem[] = [
  { label: "Goals", icon: Goal, href: "/goals" },
  { label: "Projects", icon: FolderKanban, href: "/projects" },
  { label: "Weekly review", icon: CalendarDays, href: "/weekly-review" },
  { label: "Experiments", icon: FlaskConical, href: "/experiments" },
  { label: "Data", icon: DatabaseBackup, href: "/data" },
];

const mobileNavigationItems: NavigationItem[] = [
  { label: "Goals", icon: Goal, href: "/goals" },
  { label: "Projects", icon: FolderKanban, href: "/projects" },
  { label: "Insights", icon: BrainCircuit, href: "/insights" },
  { label: "Routines", icon: Repeat2, href: "/routines" },
  { label: "Timeline", icon: CalendarDays, href: "/timeline" },
  { label: "Today", icon: LayoutDashboard, href: "/" },
  { label: "Analytics", icon: BarChart3, href: "/analytics" },
  { label: "Weekly review", icon: ClipboardCheck, href: "/weekly-review" },
  { label: "Experiments", icon: FlaskConical, href: "/experiments" },
  { label: "Data", icon: DatabaseBackup, href: "/data" },
  { label: "Settings", icon: Settings2, href: "/settings" },
];

const MOBILE_DIAL_ITEM_WIDTH = 76;

function isCurrentPath(pathname: string, href?: string) {
  if (!href) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function AppNavigationLink({
  href,
  onClick,
  target,
  download,
  ...props
}: Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string }) {
  const router = useRouter();
  const { isOnline } = usePwa();

  return (
    <a
      href={href}
      target={target}
      download={download}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          download ||
          (target && target !== "_self") ||
          !isOnline
        ) {
          return;
        }
        event.preventDefault();
        router.push(href);
      }}
      {...props}
    />
  );
}

function Brand() {
  return (
    <AppNavigationLink href="/" className="flex items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[0_7px_18px_rgba(82,79,201,0.22)]">
        <CheckCircle2 className="size-[18px]" strokeWidth={2.4} aria-hidden="true" />
      </div>
      <div>
        <p className="text-[0.9375rem] font-bold leading-4 tracking-[-0.02em]">Daily OS</p>
        <p className="mt-1 text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Personal workspace
        </p>
      </div>
    </AppNavigationLink>
  );
}

function NavigationGroup({ label, items }: { label: string; items: NavigationItem[] }) {
  const pathname = usePathname();

  return (
    <div>
      <p className="mb-2 px-3 text-[0.625rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <nav className="space-y-1" aria-label={label}>
        {items.map((item) => {
          const Icon = item.icon;
          const active = isCurrentPath(pathname, item.href);
          const className = cn(
            "group flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
            active
              ? "bg-primary/9 text-primary"
              : "text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-default disabled:opacity-65",
          );
          const content = (
            <>
              <Icon className={cn("size-[18px]", active && "text-primary")} />
              <span className="flex-1">{item.label}</span>
              {!item.href && (
                <span className="text-[0.5625rem] font-bold uppercase tracking-wider text-muted-foreground/60">Soon</span>
              )}
            </>
          );

          return item.href ? (
            <AppNavigationLink key={item.label} href={item.href} aria-current={active ? "page" : undefined} className={className}>
              {content}
            </AppNavigationLink>
          ) : (
            <button key={item.label} type="button" disabled className={className}>
              {content}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function Sidebar() {
  const pathname = usePathname();
  return (
    <aside aria-label="Daily OS sidebar" className="fixed inset-y-0 left-0 z-20 hidden w-[248px] border-r border-sidebar-border bg-sidebar lg:flex lg:flex-col">
      <div className="flex h-[76px] items-center px-6"><Brand /></div>
      <div className="flex flex-1 flex-col gap-7 overflow-y-auto px-3 py-5">
        <NavigationGroup label="Workspace" items={primaryNavigation} />
        <NavigationGroup label="Plan & reflect" items={planningNavigation} />
      </div>
      <div className="m-3 rounded-2xl border border-primary/10 bg-primary/[0.055] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="grid size-8 place-items-center rounded-lg bg-card text-primary shadow-sm"><Sparkles className="size-4" aria-hidden="true" /></div>
          <Badge variant="outline" className="bg-card/70 text-[0.5625rem] uppercase tracking-wider">Phase 18</Badge>
        </div>
        <p className="text-xs font-semibold text-foreground">Final polish complete</p>
        <p className="mt-1.5 text-[0.6875rem] leading-5 text-muted-foreground">Accessible, responsive, and offline-ready.</p>
      </div>
      <div className="border-t border-sidebar-border p-3">
        <AppNavigationLink href="/settings" aria-current={isCurrentPath(pathname, "/settings") ? "page" : undefined} className={cn("flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", isCurrentPath(pathname, "/settings") ? "bg-primary/9 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
          <Settings2 className="size-[18px]" /> Settings
        </AppNavigationLink>
      </div>
    </aside>
  );
}

function MobileHeader() {
  const { isOnline } = usePwa();
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border/80 bg-background/90 px-4 backdrop-blur-xl lg:hidden">
      <Brand />
      <Badge role="status" aria-live="polite" variant={isOnline ? "success" : "warning"}><span aria-hidden="true" className={cn("size-1.5 rounded-full", isOnline ? "bg-success" : "bg-warning")} />{isOnline ? "Local" : "Offline"}</Badge>
    </header>
  );
}

function MobileNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { isOnline } = usePwa();
  const currentIndex = Math.max(
    0,
    mobileNavigationItems.findIndex((item) => isCurrentPath(pathname, item.href)),
  );
  const [centeredIndex, setCenteredIndex] = useState(currentIndex);
  const dialRef = useRef<HTMLDivElement>(null);
  const scrollSettleTimerRef = useRef<number | null>(null);
  const userScrollingRef = useRef(false);
  const pointerActiveRef = useRef(false);
  const navigationStartedRef = useRef(false);

  const navigateToIndex = useCallback((index: number) => {
    const item = mobileNavigationItems[index];
    if (!item?.href || isCurrentPath(pathname, item.href) || navigationStartedRef.current) return;
    navigationStartedRef.current = true;
    if (isOnline) router.push(item.href);
    else window.location.assign(item.href);
  }, [isOnline, pathname, router]);

  const scheduleSettledNavigation = useCallback((index: number) => {
    if (scrollSettleTimerRef.current !== null) {
      window.clearTimeout(scrollSettleTimerRef.current);
    }
    const settle = () => {
      if (pointerActiveRef.current) {
        scrollSettleTimerRef.current = window.setTimeout(settle, 100);
        return;
      }
      userScrollingRef.current = false;
      scrollSettleTimerRef.current = null;
      navigateToIndex(index);
    };
    scrollSettleTimerRef.current = window.setTimeout(settle, 180);
  }, [navigateToIndex]);

  const moveDialTo = useCallback((index: number, focus = false) => {
    const boundedIndex = Math.max(0, Math.min(mobileNavigationItems.length - 1, index));
    setCenteredIndex(boundedIndex);
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    dialRef.current?.scrollTo({
      left: boundedIndex * MOBILE_DIAL_ITEM_WIDTH,
      behavior,
    });
    if (focus) {
      window.requestAnimationFrame(() => {
        dialRef.current
          ?.querySelector<HTMLElement>(`[data-mobile-nav-index="${boundedIndex}"]`)
          ?.focus();
      });
    }
  }, []);

  useEffect(() => {
    const dial = dialRef.current;
    if (!dial) return;
    const handleWheel = (event: WheelEvent) => {
      userScrollingRef.current = true;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      dial.scrollLeft += event.deltaY;
    };
    dial.addEventListener("wheel", handleWheel, { passive: false });
    return () => dial.removeEventListener("wheel", handleWheel);
  }, []);

  useEffect(() => {
    navigationStartedRef.current = false;
    userScrollingRef.current = false;
    pointerActiveRef.current = false;
    if (scrollSettleTimerRef.current !== null) {
      window.clearTimeout(scrollSettleTimerRef.current);
      scrollSettleTimerRef.current = null;
    }
    const frame = window.requestAnimationFrame(() => {
      setCenteredIndex(currentIndex);
      dialRef.current?.scrollTo({
        left: currentIndex * MOBILE_DIAL_ITEM_WIDTH,
        behavior: "auto",
      });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      if (scrollSettleTimerRef.current !== null) {
        window.clearTimeout(scrollSettleTimerRef.current);
      }
    };
  }, [currentIndex]);

  function handleDialKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const link = (event.target as HTMLElement).closest<HTMLElement>("[data-mobile-nav-index]");
    if (!link) return;
    const index = Number(link.dataset.mobileNavIndex);
    let nextIndex: number | null = null;

    if (event.key === "ArrowRight") nextIndex = index + 1;
    if (event.key === "ArrowLeft") nextIndex = index - 1;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = mobileNavigationItems.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    moveDialTo(nextIndex, true);
  }

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 h-[calc(6.75rem+env(safe-area-inset-bottom))] px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:hidden"
    >
      <div className="relative h-[6.25rem]">
        <svg
          aria-hidden="true"
          viewBox="0 0 400 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full overflow-visible"
          style={{ filter: "drop-shadow(0 -10px 24px rgba(20, 21, 34, 0.12))" }}
        >
          <path
            d="M22 20 H142 C164 20 166 2 200 2 C234 2 236 20 258 20 H378 C390 20 398 30 398 42 V76 C398 88 390 98 378 98 H22 C10 98 2 88 2 76 V42 C2 30 10 20 22 20 Z"
            fill="var(--card)"
            fillOpacity="0.97"
            stroke="var(--border-strong)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1 z-0 size-[76px] -translate-x-1/2 rounded-full border border-primary/15 bg-primary/[0.07]" />
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1.5 z-20 h-1 w-7 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_14px_rgba(80,80,197,0.5)]" />

        <div
          ref={dialRef}
          data-testid="mobile-navigation-dial"
          onPointerDown={() => {
            pointerActiveRef.current = true;
            userScrollingRef.current = true;
          }}
          onPointerUp={() => {
            pointerActiveRef.current = false;
          }}
          onPointerCancel={() => {
            pointerActiveRef.current = false;
          }}
          onScroll={(event) => {
            const nextIndex = Math.max(
              0,
              Math.min(
                mobileNavigationItems.length - 1,
                Math.round(event.currentTarget.scrollLeft / MOBILE_DIAL_ITEM_WIDTH),
              ),
            );
            setCenteredIndex(nextIndex);
            if (userScrollingRef.current) scheduleSettledNavigation(nextIndex);
          }}
          onKeyDown={handleDialKeyDown}
          className="dial-scrollbar relative z-10 flex h-full touch-pan-x snap-x snap-mandatory items-center overflow-x-auto overscroll-x-contain"
          style={{ paddingInline: `calc(50% - ${MOBILE_DIAL_ITEM_WIDTH / 2}px)` }}
        >
          {mobileNavigationItems.map((item, index) => {
            const Icon = item.icon;
            const current = isCurrentPath(pathname, item.href);
            const centered = centeredIndex === index;
            const distance = Math.abs(centeredIndex - index);
            return (
              <a
                key={item.label}
                href={item.href!}
                data-mobile-nav-index={index}
                data-centered={centered ? "true" : "false"}
                aria-current={current ? "page" : undefined}
                onFocus={() => moveDialTo(index)}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !isOnline) return;
                  event.preventDefault();
                  navigateToIndex(index);
                }}
                className={cn(
                  "group relative flex h-[74px] w-[76px] shrink-0 snap-center flex-col items-center justify-center gap-1.5 rounded-2xl px-1 outline-none transition-[transform,color] duration-200 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  centered ? "text-foreground" : current ? "text-primary" : "text-muted-foreground",
                )}
                style={{
                  transform: `translateY(${centered ? -8 : 7 + Math.min(distance, 3) * 2}px) scale(${centered ? 1.06 : Math.max(0.9, 1 - distance * 0.035)})`,
                }}
              >
                {current && (
                  <span aria-hidden="true" className="absolute right-2 top-1.5 size-1.5 rounded-full bg-success ring-2 ring-card" />
                )}
                <span
                  className={cn(
                    "grid place-items-center rounded-xl transition-[width,height,background-color,color]",
                    centered
                      ? "size-10 bg-primary text-primary-foreground shadow-[0_7px_18px_rgba(80,80,197,0.28)]"
                      : current
                        ? "size-8 bg-primary/10 text-primary"
                        : "size-8 text-muted-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="size-[18px]" strokeWidth={centered ? 2.25 : 1.8} />
                </span>
                <span className={cn("block w-full truncate text-center text-[0.5625rem]", centered ? "font-bold" : "font-semibold")}>{item.label}</span>
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

function StorageHealthBanner() {
  const { status, message, recoveryKey } = useAppData();
  if (status !== "corrupted" && status !== "unavailable") return null;

  return (
    <div role="alert" className="border-b border-destructive/20 bg-destructive/7 px-4 py-3 sm:px-7 lg:px-9 xl:px-12">
      <div className="mx-auto flex max-w-[1440px] items-start gap-3 text-sm">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
        <div>
          <p className="font-semibold text-foreground">Local data needs attention</p>
          <p className="mt-1 leading-5 text-muted-foreground">{message ?? "Browser storage could not be read safely. Existing data has not been silently overwritten."}</p>
          {recoveryKey && <p className="mt-1 font-mono text-[0.625rem] text-muted-foreground">Recovery copy: {recoveryKey}</p>}
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          const main = document.getElementById("main-content");
          main?.focus();
          main?.scrollIntoView({ block: "start" });
        }}
        className="skip-link fixed left-4 z-[100] rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-xl outline-none transition-[top] focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
      >
        Skip to main content
      </a>
      <Sidebar />
      <MobileHeader />
      <div className="lg:pl-[248px]">
        <StorageHealthBanner />
        <main id="main-content" tabIndex={-1} className="min-h-dvh pb-[calc(7.25rem+env(safe-area-inset-bottom))] outline-none lg:pb-0">
          {children}
        </main>
      </div>
      <MobileNavigation />
      <FocusTimerBar />
    </div>
  );
}

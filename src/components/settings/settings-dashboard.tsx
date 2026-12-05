"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Bell,
  Check,
  CloudOff,
  Clock3,
  DatabaseBackup,
  Download,
  HardDrive,
  Import,
  Monitor,
  Moon,
  Repeat2,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Wifi,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useAppData } from "@/hooks/use-app-data";
import { usePwa } from "@/hooks/use-pwa";
import { useSettings } from "@/hooks/use-settings";
import { APP_FEEDBACK_URL, APP_RELEASE_STATUS, APP_VERSION } from "@/lib/app-info";
import { formatBytes } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { AppSettings } from "@/types";

const THEMES: Array<{
  value: AppSettings["theme"];
  label: string;
  description: string;
  icon: typeof Sun;
}> = [
  { value: "light", label: "Light", description: "Always use the light palette", icon: Sun },
  { value: "dark", label: "Dark", description: "Always use the dark palette", icon: Moon },
  { value: "system", label: "System", description: "Follow this device", icon: Monitor },
];

function SettingsLoading() {
  return <AppShell><div className="mx-auto max-w-[1200px] px-4 py-7 sm:px-7 lg:px-9 xl:px-12"><Skeleton className="h-5 w-28" /><Skeleton className="mt-3 h-11 w-72" /><div className="mt-7 grid gap-4 lg:grid-cols-2"><Skeleton className="h-[340px]" /><Skeleton className="h-[340px]" /><Skeleton className="h-[300px]" /><Skeleton className="h-[300px]" /></div></div></AppShell>;
}

function formatTimestamp(timestamp: string | null) {
  if (!timestamp) return "Never";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

export function SettingsDashboard() {
  const {
    data,
    status,
    approximateUsage,
  } = useAppData();
  const { settings, routines, updateSettings } = useSettings();
  const {
    isOnline,
    isInstalled,
    canInstall,
    serviceWorkerReady,
    registrationError,
    install,
  } = usePwa();
  const [now, setNow] = useState<Date | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setNotificationPermission("Notification" in window ? Notification.permission : "unsupported");
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const enableNotifications = async () => {
    if (!("Notification" in window)) {
      setNotificationPermission("unsupported");
      return;
    }
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    window.dispatchEvent(new Event("daily-os:notification-permission"));
  };

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    updateClock();
    const timer = window.setInterval(updateClock, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  if (!data || !settings || status === "initializing") return <SettingsLoading />;

  const totalRecords =
    data.routines.length +
    data.routineTasks.length +
    data.routineVersions.length +
    data.dailyPlans.length +
    data.dailyTaskInstances.length +
    data.dailyLogs.length +
    data.projects.length +
    data.goals.length;
  const timePreview = now
    ? new Intl.DateTimeFormat(undefined, {
        hour: "numeric",
        minute: "2-digit",
        hour12: settings.timeFormat === "12h",
      }).format(now)
    : "—";

  return (
    <AppShell>
      <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><Badge variant="outline" className="mb-3"><Settings2 className="size-3" />Settings</Badge><h1 className="text-[2rem] font-bold leading-tight tracking-[-0.045em] sm:text-[2.45rem]">Make Daily OS yours<span className="text-primary">.</span></h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[0.9375rem]">Preferences save immediately to this browser and never leave the device.</p></div><Badge variant="success" className="h-8 self-start px-3 sm:self-auto"><Check className="size-3" />Saved locally</Badge></header>

        <div className="mt-7 grid items-start gap-4 lg:grid-cols-2">
          <Card><CardHeader><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Sun className="size-5" /></span><div><CardTitle>Appearance</CardTitle><CardDescription>Choose how the application looks on this device.</CardDescription></div></div></CardHeader><CardContent><div className="grid gap-2 sm:grid-cols-3">{THEMES.map((theme) => { const Icon = theme.icon; const active = settings.theme === theme.value; return <button key={theme.value} type="button" aria-pressed={active} onClick={() => updateSettings({ theme: theme.value })} className={cn("rounded-xl border p-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", active ? "border-primary bg-primary/8" : "border-border hover:bg-muted/50")}><div className="flex items-center justify-between"><Icon className={cn("size-4", active ? "text-primary" : "text-muted-foreground")} />{active && <Check className="size-3.5 text-primary" />}</div><p className="mt-3 text-xs font-semibold">{theme.label}</p><p className="mt-1 text-[0.625rem] leading-4 text-muted-foreground">{theme.description}</p></button>; })}</div></CardContent></Card>

          <Card><CardHeader><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-success/10 text-success"><Repeat2 className="size-5" /></span><div><CardTitle>Planning defaults</CardTitle><CardDescription>Set the routine and calendar convention used by new views.</CardDescription></div></div></CardHeader><CardContent className="space-y-5"><div><label htmlFor="default-routine" className="text-xs font-semibold">Default routine</label><Select id="default-routine" value={settings.defaultRoutineId ?? ""} onChange={(event) => updateSettings({ defaultRoutineId: event.target.value || null })} className="mt-1.5"><option value="">No default routine</option>{routines.map((routine) => <option key={routine.id} value={routine.id}>{routine.name}{routine.isActive ? "" : " (inactive)"}</option>)}</Select><p className="mt-1.5 text-[0.625rem] text-muted-foreground">Today falls back to the first active routine scheduled for the date.</p></div><div><p className="text-xs font-semibold">Week starts on</p><div className="mt-2 grid grid-cols-2 rounded-xl bg-muted p-1">{[[1, "Monday"], [0, "Sunday"]].map(([value, label]) => <button key={label} type="button" aria-pressed={settings.weekStartsOn === value} onClick={() => updateSettings({ weekStartsOn: value as 0 | 1 })} className={cn("rounded-lg px-3 py-2 text-xs font-semibold", settings.weekStartsOn === value ? "bg-card shadow-sm" : "text-muted-foreground")}>{label}</button>)}</div></div></CardContent></Card>

          <Card><CardHeader><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-warning/10 text-warning-foreground"><Clock3 className="size-5" /></span><div><CardTitle>Time format</CardTitle><CardDescription>Choose how clocks and scheduled times are presented.</CardDescription></div></div></CardHeader><CardContent><div className="grid grid-cols-2 rounded-xl bg-muted p-1">{[["12h", "12-hour"], ["24h", "24-hour"]].map(([value, label]) => <button key={value} type="button" aria-pressed={settings.timeFormat === value} onClick={() => updateSettings({ timeFormat: value as "12h" | "24h" })} className={cn("rounded-lg px-3 py-2 text-xs font-semibold", settings.timeFormat === value ? "bg-card shadow-sm" : "text-muted-foreground")}>{label}</button>)}</div><div className="mt-4 flex items-center justify-between rounded-xl border border-border bg-muted/25 p-4"><div><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Preview</p><p className="mt-1 font-mono text-xl font-bold">{timePreview}</p></div><Clock3 className="size-5 text-muted-foreground" /></div></CardContent></Card>

          <Card>
            <CardHeader><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Bell className="size-5" /></span><div><CardTitle>Notifications</CardTitle><CardDescription>Schedule local reminders for tasks and planning.</CardDescription></div></div></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4">
                <div><p className="text-xs font-semibold">Browser permission</p><p className="mt-1 text-[0.625rem] text-muted-foreground">{notificationPermission === "granted" ? "Permission granted on this device." : notificationPermission === "denied" ? "Blocked by the browser. Change this site's permissions in browser settings." : notificationPermission === "unsupported" ? "This browser does not support notifications." : "Allow notifications to receive scheduled reminders."}</p></div>
                <Button size="sm" variant="outline" disabled={notificationPermission === "granted" || notificationPermission === "denied" || notificationPermission === "unsupported"} onClick={() => void enableNotifications()}>{notificationPermission === "granted" ? "Enabled" : "Enable notifications"}</Button>
              </div>
              {([
                ["taskReminders", "Task reminders", "5 minutes before a scheduled task."],
                ["routineReminders", "Routine reminders", "15 minutes before the first pending task in a daily routine."],
                ["dailyPlanning", "Daily planning", "A daily prompt to review your priorities."],
                ["weeklyReview", "Weekly review", "A recurring prompt to review the previous week."],
              ] as const).map(([key, label, description]) => (
                <div key={key} className="flex items-center justify-between gap-4 rounded-xl border border-border p-4">
                  <div><p className="text-xs font-semibold">{label}</p><p className="mt-1 text-[0.625rem] leading-4 text-muted-foreground">{description}</p></div>
                  <Switch checked={settings.notifications[key]} onCheckedChange={(value: boolean) => updateSettings({ notifications: { ...settings.notifications, [key]: value } })} aria-label={label} />
                </div>
              ))}
              <div className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-2">
                <label className="text-xs font-semibold">Daily planning time<input type="time" value={settings.notifications.dailyPlanningTime} onChange={(event) => updateSettings({ notifications: { ...settings.notifications, dailyPlanningTime: event.target.value } })} className="mt-2 block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal" /></label>
                <label className="text-xs font-semibold">Weekly review time<input type="time" value={settings.notifications.weeklyReviewTime} onChange={(event) => updateSettings({ notifications: { ...settings.notifications, weeklyReviewTime: event.target.value } })} className="mt-2 block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal" /></label>
                <label className="text-xs font-semibold sm:col-span-2">Weekly review day<Select value={String(settings.notifications.weeklyReviewDay)} onChange={(event) => updateSettings({ notifications: { ...settings.notifications, weeklyReviewDay: Number(event.target.value) } })} className="mt-2"><option value="0">Sunday</option><option value="1">Monday</option><option value="2">Tuesday</option><option value="3">Wednesday</option><option value="4">Thursday</option><option value="5">Friday</option><option value="6">Saturday</option></Select></label>
              </div>
              <p className="flex gap-2 text-[0.625rem] leading-4 text-muted-foreground"><ShieldCheck className="size-3.5 shrink-0" />Reminders are stored and scheduled on this device. They require browser permission and the app to have been opened; browsers may delay timers while the device sleeps.</p>
            </CardContent>
          </Card>

          <Card id="data"><CardHeader><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-success/10 text-success"><DatabaseBackup className="size-5" /></span><div><CardTitle>Data controls</CardTitle><CardDescription>Open the validated backup and recovery workflows.</CardDescription></div></div></CardHeader><CardContent className="grid gap-2 sm:grid-cols-3"><Button asChild variant="outline"><Link href="/data#export"><Download />Export data</Link></Button><Button asChild variant="outline"><Link href="/data#import"><Import />Import data</Link></Button><Button asChild variant="outline" className="text-destructive hover:text-destructive"><Link href="/data#clear"><Trash2 />Clear data</Link></Button></CardContent></Card>

          <Card><CardHeader><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Smartphone className="size-5" /></span><div><CardTitle>Offline app</CardTitle><CardDescription>Install Daily OS and verify cached startup readiness.</CardDescription></div></div></CardHeader><CardContent><div className="grid grid-cols-3 gap-2"><div className="rounded-xl bg-muted/40 p-3"><p className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Connection</p><p className="mt-1 flex items-center gap-1.5 text-xs font-bold">{isOnline ? <Wifi className="size-3.5 text-success" /> : <CloudOff className="size-3.5 text-warning-foreground" />}{isOnline ? "Online" : "Offline"}</p></div><div className="rounded-xl bg-muted/40 p-3"><p className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Offline cache</p><p className="mt-1 text-xs font-bold">{serviceWorkerReady ? "Ready" : process.env.NODE_ENV === "development" ? "Production only" : "Preparing"}</p></div><div className="rounded-xl bg-muted/40 p-3"><p className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Install</p><p className="mt-1 text-xs font-bold">{isInstalled ? "Installed" : canInstall ? "Available" : "Browser menu"}</p></div></div>{registrationError && <p className="mt-3 rounded-xl bg-destructive/7 p-3 text-xs text-destructive">Service worker: {registrationError}</p>}<Button className="mt-4 w-full" disabled={isInstalled || !canInstall} onClick={() => void install()}><Download />{isInstalled ? "Daily OS is installed" : canInstall ? "Install Daily OS" : "Use browser menu to install"}</Button><p className="mt-2 text-center text-[0.625rem] leading-4 text-muted-foreground">The install prompt is controlled by your browser and may be unavailable inside an embedded preview.</p></CardContent></Card>

          <Card><CardHeader><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><HardDrive className="size-5" /></span><div><CardTitle>Storage information</CardTitle><CardDescription>Approximate size and document metadata for this browser.</CardDescription></div></div></CardHeader><CardContent><div className="grid grid-cols-2 gap-2"><div className="rounded-xl bg-muted/40 p-3"><p className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Local usage</p><p className="mt-1 text-sm font-bold">{formatBytes(approximateUsage)}</p></div><div className="rounded-xl bg-muted/40 p-3"><p className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Records</p><p className="mt-1 text-sm font-bold">{totalRecords}</p></div><div className="rounded-xl bg-muted/40 p-3"><p className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Schema</p><p className="mt-1 text-sm font-bold">v{data.schemaVersion}</p></div><div className="rounded-xl bg-muted/40 p-3"><p className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">Namespace</p><p className="mt-1 truncate font-mono text-[0.6875rem] font-bold">routine-tracker:data</p></div></div><dl className="mt-4 space-y-2 border-t border-border pt-4 text-xs"><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Created</dt><dd className="text-right font-medium">{formatTimestamp(data.meta.createdAt)}</dd></div><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Last updated</dt><dd className="text-right font-medium">{formatTimestamp(data.meta.updatedAt)}</dd></div><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Last exported</dt><dd className="text-right font-medium">{formatTimestamp(data.meta.lastExportedAt)}</dd></div></dl></CardContent></Card>
        </div>

        <Card className="mt-4"><CardContent className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><Settings2 className="size-5" /></span><div className="flex-1"><p className="text-sm font-semibold">Daily OS {APP_VERSION}</p><p className="mt-1 text-xs text-muted-foreground">{APP_RELEASE_STATUS} release · Frontend only · Local storage schema v{data.schemaVersion}</p></div><Badge variant="success">No cloud connection</Badge></CardContent></Card>
        <nav aria-label="Product information" className="mt-5 flex flex-wrap gap-x-5 gap-y-3 px-1 text-xs font-medium text-muted-foreground"><Link href="/about" className="hover:text-primary">About</Link><Link href="/help" className="hover:text-primary">Help and user guide</Link><Link href="/privacy" className="hover:text-primary">Privacy</Link><a href={APP_FEEDBACK_URL} target="_blank" rel="noreferrer" className="hover:text-primary">Feedback / report a bug</a></nav>
      </div>
    </AppShell>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Download, FileJson, Repeat2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Help and user guide",
  description: "Learn how to set up Daily OS, plan your day, install the PWA, and protect your data.",
};

export default function HelpPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1000px] px-4 py-7 sm:px-7 sm:py-9 lg:px-9 xl:px-12">
        <header>
          <Badge variant="outline" className="mb-3">Help and documentation</Badge>
          <h1 className="text-[2rem] font-bold tracking-[-0.045em] sm:text-[2.45rem]">A practical guide to Daily OS<span className="text-primary">.</span></h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">Set up a routine, use it to plan and execute each day, review your progress, and keep an independent backup of your data.</p>
        </header>
        <section className="mt-7 grid gap-4 sm:grid-cols-3">
          <Card><CardHeader><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Repeat2 className="size-5" /></span><CardTitle>1. Build a routine</CardTitle><CardDescription>Create a reusable schedule and add the tasks you want to repeat.</CardDescription></CardHeader><CardContent><Button asChild variant="outline" className="w-full"><Link href="/routines">Open routines <ArrowRight /></Link></Button></CardContent></Card>
          <Card><CardHeader><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><FileJson className="size-5" /></span><CardTitle>2. Run your day</CardTitle><CardDescription>Generate today’s plan, start tasks, record progress, and adjust the schedule when needed.</CardDescription></CardHeader><CardContent><Button asChild variant="outline" className="w-full"><Link href="/">Open Today <ArrowRight /></Link></Button></CardContent></Card>
          <Card><CardHeader><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Download className="size-5" /></span><CardTitle>3. Protect your data</CardTitle><CardDescription>Export a JSON backup regularly and keep it somewhere separate from this browser.</CardDescription></CardHeader><CardContent><Button asChild variant="outline" className="w-full"><Link href="/data#export">Back up data <ArrowRight /></Link></Button></CardContent></Card>
        </section>
        <div className="mt-7 space-y-4">
          <Card><CardHeader><CardTitle>Set up your first routine</CardTitle></CardHeader><CardContent className="space-y-2 text-sm leading-6 text-muted-foreground"><ol className="list-decimal space-y-2 pl-5"><li>Open <Link href="/routines" className="font-medium text-primary hover:underline">Routines</Link> and create a routine from a template or start with a custom routine.</li><li>Add tasks with a title, time, estimated duration, category, and recurrence that matches your schedule.</li><li>Activate the routine and include the days on which it should run. Set it as the default if it is your usual schedule.</li><li>Open Today. Daily OS creates one plan for the local date and keeps its task snapshots stable even if you later edit the routine.</li></ol></CardContent></Card>
          <Card><CardHeader><CardTitle>Execute and review work</CardTitle></CardHeader><CardContent className="space-y-2 text-sm leading-6 text-muted-foreground"><p>Start a task when you begin. Pause or resume it as needed, record partial progress, add notes, and mark it complete, skipped, missed, or rescheduled. The original planned time remains separate from later schedule adjustments.</p><p>Use Timeline to compare planned and actual activity. Analytics, Daily Score, Goals, Projects, Insights, Weekly Review, and Experiments summarize records already stored in your browser. Metrics may show insufficient data until you have recorded enough activity.</p></CardContent></Card>
          <Card id="install"><CardHeader><CardTitle>Install the offline app</CardTitle><CardDescription>Installation is optional; local persistence works in the browser too.</CardDescription></CardHeader><CardContent className="space-y-2 text-sm leading-6 text-muted-foreground"><ol className="list-decimal space-y-2 pl-5"><li>Open Daily OS from a secure HTTPS address or from localhost.</li><li>Open Settings and find Offline app. Use Install when the browser offers it, or use the browser menu’s Install app / Add to Home Screen action.</li><li>Keep the application open until the offline cache reports Ready.</li><li>Test offline startup only after the cache is ready. The service worker stores the application shell, not your personal records.</li></ol><p>Install prompts vary by browser and may be suppressed inside embedded previews. A browser’s private-browsing mode may restrict persistent storage or service workers.</p></CardContent></Card>
          <Card id="backups"><CardHeader><CardTitle>Back up and restore data</CardTitle></CardHeader><CardContent className="space-y-2 text-sm leading-6 text-muted-foreground"><p>Open <Link href="/data" className="font-medium text-primary hover:underline">Data</Link> and choose Export data. Save the downloaded JSON file somewhere outside the browser profile. Do this before clearing site data, changing browser profiles, reinstalling the operating system, or moving to another device.</p><p>To restore, choose the JSON file on the Data page. Review the validation result and record counts, then select Merge or Replace. Merge combines records and uses imported records for matching IDs. Replace makes the selected backup the complete active workspace. Both operations attempt to create a local recovery copy first.</p><p>Do not rely only on recovery keys: they are stored in the same browser storage area and may be removed with site data.</p><Button asChild variant="outline" className="mt-2"><Link href="/data"><FileJson />Open data management</Link></Button></CardContent></Card>
          <Card><CardHeader><CardTitle>Storage and import errors</CardTitle></CardHeader><CardContent className="space-y-2 text-sm leading-6 text-muted-foreground"><p>If Daily OS reports that browser storage is unavailable, check that the browser allows site storage, leave private browsing if it restricts persistence, and retry in a supported modern browser. If the browser quota is full, export a backup before removing other site data.</p><p>If stored data fails validation, Daily OS protects the original value from ordinary writes and may create a recovery copy. Do not repeatedly clear or overwrite storage. Export or inspect any available recovery data before choosing an explicit reset.</p><p>An import can be rejected if it is not valid JSON, exceeds the 20 MB file limit, has invalid relationships, or uses a schema newer than this application supports. Keep the original file and verify that it is a Daily OS backup before retrying.</p></CardContent></Card>
          <Card><CardHeader><CardTitle>Notifications and offline troubleshooting</CardTitle></CardHeader><CardContent className="space-y-2 text-sm leading-6 text-muted-foreground"><p>Notifications require browser support and permission. The page must have been opened so its local timers can be scheduled. Browser suspension, device sleep, and closing the app can delay or prevent reminders; they are not guaranteed alarms.</p><p>If an old interface appears after an update, refresh once or close and reopen the installed app so the service worker can activate the new application shell. Do not clear site data unless you have an exported backup.</p><p>If an offline page was not cached before disconnecting, reconnect once to let the app finish preparing its cache, then retry.</p></CardContent></Card>
        </div>
        <div className="mt-7 flex flex-wrap items-center gap-3 text-sm">
          <Link href="/privacy" className="font-medium text-primary hover:underline">Read the privacy explanation</Link>
          <a href="https://github.com/ItsPinion/daily-routine-tracker/issues" target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">Report a bug or request help</a>
        </div>
      </div>
    </AppShell>
  );
}

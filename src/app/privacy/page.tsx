import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Daily OS stores, protects, and lets you control personal data.",
};

export default function PrivacyPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[900px] px-4 py-7 sm:px-7 sm:py-9 lg:px-9 xl:px-12">
        <header>
          <Badge variant="outline" className="mb-3">Privacy and data ownership</Badge>
          <h1 className="text-[2rem] font-bold tracking-[-0.045em] sm:text-[2.45rem]">Your data stays yours<span className="text-primary">.</span></h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">Daily OS is designed to work without an account, hosted database, or cloud synchronization. Your personal workspace is stored by your browser on this device.</p>
        </header>
        <div className="mt-7 space-y-4">
          <Card><CardHeader><CardTitle>Where data is stored</CardTitle><CardDescription>Local browser storage, not a Daily OS server.</CardDescription></CardHeader><CardContent className="space-y-2 text-sm leading-6 text-muted-foreground"><p>Routines, daily plans, task history, goals, projects, scores, and preferences are saved in this browser’s localStorage for this website origin and browser profile.</p><p>Daily OS does not create user accounts, send personal records to a cloud database, or synchronize data between devices. The service worker caches application files for offline use; it does not cache or upload your personal records.</p></CardContent></Card>
          <Card><CardHeader><CardTitle>What leaves the device</CardTitle></CardHeader><CardContent className="space-y-2 text-sm leading-6 text-muted-foreground"><p>Normal application operations are performed in the browser. There is no built-in analytics or advertising tracker. Browser notification permission is requested only when you choose to enable reminders; reminder scheduling is local and best-effort.</p><p>Opening the public website necessarily makes ordinary network requests to the hosting provider to retrieve application code and assets. Those hosting requests are separate from the local personal-data store.</p></CardContent></Card>
          <Card><CardHeader><CardTitle>Export, import, and backups</CardTitle></CardHeader><CardContent className="space-y-2 text-sm leading-6 text-muted-foreground"><p>Use <Link href="/data" className="font-medium text-primary hover:underline">Data → Export</Link> to download a JSON copy of your complete application document. Export is generated locally in the browser; Daily OS does not upload the file.</p><p>Import first validates the selected file and shows a preview. You choose whether to merge or replace. Before import or clearing, Daily OS attempts to keep a recovery copy in browser storage.</p><p>Keep a copy somewhere you control. Browser site-data clearing, profile deletion, device loss, or storage eviction can remove both active data and local recovery copies. A local recovery copy is not a substitute for an exported backup.</p></CardContent></Card>
          <Card><CardHeader><CardTitle>Delete and move your data</CardTitle></CardHeader><CardContent className="space-y-2 text-sm leading-6 text-muted-foreground"><p>You can clear the active workspace from the Data page after typing the confirmation phrase. To move to another browser or device, export a backup on the old device and import it on the new one.</p><p>Daily OS cannot recover a file or browser profile that you have deleted. The application does not have a remote copy to restore.</p></CardContent></Card>
          <Card><CardHeader><CardTitle>Browser permissions and limitations</CardTitle></CardHeader><CardContent className="space-y-2 text-sm leading-6 text-muted-foreground"><p>Notifications are optional and controlled by your browser. They may be delayed or missed when the page is suspended, the device sleeps, or the application is closed. You can revoke permission in browser settings.</p><p>Anyone with access to your unlocked browser profile may be able to access its local Daily OS data. Use your device’s screen lock and browser profile protections.</p></CardContent></Card>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">For practical backup and recovery steps, see the <Link href="/help#backups" className="font-medium text-primary hover:underline">user guide</Link>.</p>
      </div>
    </AppShell>
  );
}

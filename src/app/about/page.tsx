import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpen, GitBranch, ShieldCheck, Smartphone } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_NAME, APP_RELEASE_STATUS, APP_RELEASE_TITLE, APP_REPOSITORY_URL, APP_TAGLINE, APP_VERSION } from "@/lib/app-info";
import { CURRENT_SCHEMA_VERSION } from "@/lib/storage/constants";

export const metadata: Metadata = {
  title: "About",
  description: "About Daily OS, its product principles, version, and project credits.",
};

export default function AboutPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1000px] px-4 py-7 sm:px-7 sm:py-9 lg:px-9 xl:px-12">
        <header>
          <Badge variant="outline" className="mb-3">About the product</Badge>
          <h1 className="text-[2rem] font-bold tracking-[-0.045em] sm:text-[2.45rem]">{APP_NAME}<span className="text-primary">.</span></h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{APP_TAGLINE}</p>
        </header>
        <Card className="mt-7 overflow-hidden">
          <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Release information</p>
              <p className="mt-2 text-2xl font-bold tracking-tight">Daily OS {APP_VERSION}</p>
              <p className="mt-1 text-sm text-muted-foreground">{APP_RELEASE_TITLE} · Storage schema v{CURRENT_SCHEMA_VERSION} is versioned independently</p>
            </div>
            <Badge variant={APP_RELEASE_STATUS === "Stable" ? "success" : "warning"} className="self-start px-3 py-1.5">{APP_RELEASE_STATUS} release</Badge>
          </CardContent>
        </Card>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><ShieldCheck className="size-5" /></span>
              <CardTitle>Local-first by design</CardTitle>
              <CardDescription>Your records stay in this browser. Daily OS does not require an account or cloud service.</CardDescription>
            </CardHeader>
            <CardContent><Button asChild variant="outline"><Link href="/privacy">Read the privacy explanation <ArrowUpRight /></Link></Button></CardContent>
          </Card>
          <Card>
            <CardHeader>
              <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Smartphone className="size-5" /></span>
              <CardTitle>Works offline</CardTitle>
              <CardDescription>Install the application as a PWA and keep using cached workspaces without a network connection.</CardDescription>
            </CardHeader>
            <CardContent><Button asChild variant="outline"><Link href="/help#install">Installation guide <ArrowUpRight /></Link></Button></CardContent>
          </Card>
        </div>
        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Project and credits</CardTitle>
            <CardDescription>Daily OS is developed in the open as a browser-based personal productivity workspace.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-sm font-semibold">Designed and developed by ItsPinion</p><p className="mt-1 text-xs text-muted-foreground">Source code, issue tracking, and release history are maintained in the public repository.</p></div>
            <Button asChild variant="outline"><a href={APP_REPOSITORY_URL} target="_blank" rel="noreferrer"><GitBranch />View source <ArrowUpRight /></a></Button>
          </CardContent>
        </Card>
        <div className="mt-6 flex flex-wrap gap-3 text-sm">
          <Link href="/help" className="inline-flex items-center gap-2 font-medium text-primary hover:underline"><BookOpen className="size-4" />Help and user guide</Link>
          <Link href="/privacy" className="font-medium text-primary hover:underline">Privacy</Link>
          <a href={APP_REPOSITORY_URL + "/issues"} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">Report a problem</a>
        </div>
      </div>
    </AppShell>
  );
}

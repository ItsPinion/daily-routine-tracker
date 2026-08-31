"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Edit3,
  FolderKanban,
  History,
  Link2,
  ListChecks,
  PauseCircle,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { ProjectFormDialog } from "@/components/projects/project-form-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppData } from "@/hooks/use-app-data";
import { useProjects } from "@/hooks/use-projects";
import { formatDateKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Project, ProjectStatus, TaskStatus } from "@/types";

const FILTERS = ["all", "active", "completed"] as const;
type ProjectFilter = (typeof FILTERS)[number];

function formatDuration(minutes: number) {
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

function statusLabel(status: ProjectStatus | TaskStatus) {
  return status.replaceAll("_", " ");
}

function projectStatusVariant(status: ProjectStatus): "success" | "warning" | "default" | "muted" {
  if (status === "completed") return "success";
  if (status === "active") return "default";
  if (status === "on_hold") return "warning";
  return "muted";
}

function ProjectsLoading() {
  return <AppShell><div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-9 xl:px-12"><Skeleton className="h-5 w-32" /><Skeleton className="mt-3 h-11 w-80" /><div className="mt-7 grid gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-24" />)}</div><div className="mt-4 grid gap-4 xl:grid-cols-2"><Skeleton className="h-[430px]" /><Skeleton className="h-[430px]" /></div></div></AppShell>;
}

export function ProjectsDashboard() {
  const { status } = useAppData();
  const {
    summaries,
    goals,
    createProject,
    updateProject,
    deleteProject,
  } = useProjects();
  const [filter, setFilter] = useState<ProjectFilter>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  if (status === "initializing") return <ProjectsLoading />;

  const filtered = summaries.filter(({ project }) => {
    if (filter === "completed") return project.status === "completed";
    if (filter === "active") return project.status === "active" || project.status === "on_hold";
    return true;
  });
  const activeCount = summaries.filter(({ project }) => project.status === "active").length;
  const completedCount = summaries.filter(({ project }) => project.status === "completed").length;
  const totalTime = summaries.reduce((sum, summary) => sum + summary.timeSpentMinutes, 0);

  function openCreate() {
    setEditingProject(null);
    setDialogOpen(true);
  }

  function openEdit(project: Project) {
    setEditingProject(project);
    setDialogOpen(true);
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div><Badge variant="outline" className="mb-3"><FolderKanban className="size-3" />Projects</Badge><h1 className="text-[2rem] font-bold leading-tight tracking-[-0.045em] sm:text-[2.45rem]">Move meaningful work forward<span className="text-primary">.</span></h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[0.9375rem]">Group related tasks, see recorded effort, and follow the activity that moved each project.</p></div>
          <Button size="lg" onClick={openCreate}><Plus />New project</Button>
        </header>

        <section className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><FolderKanban className="size-4" /></span><div><p className="text-xl font-bold">{summaries.length}</p><p className="text-[0.6875rem] text-muted-foreground">Total projects</p></div></CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><TrendingUp className="size-4" /></span><div><p className="text-xl font-bold">{activeCount}</p><p className="text-[0.6875rem] text-muted-foreground">Active projects</p></div></CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-success/10 text-success"><CheckCircle2 className="size-4" /></span><div><p className="text-xl font-bold">{completedCount}</p><p className="text-[0.6875rem] text-muted-foreground">Completed projects</p></div></CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-warning/10 text-warning-foreground"><Clock3 className="size-4" /></span><div><p className="text-xl font-bold">{formatDuration(totalTime)}</p><p className="text-[0.6875rem] text-muted-foreground">Total recorded time</p></div></CardContent></Card>
        </section>

        <div className="mt-5 flex items-center justify-between gap-3 border-b border-border pb-4"><div className="inline-flex rounded-xl bg-muted p-1">{FILTERS.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)} className={cn("rounded-lg px-4 py-2 text-xs font-semibold capitalize", filter === item ? "bg-card shadow-sm" : "text-muted-foreground")}>{item}</button>)}</div><p className="text-xs text-muted-foreground">{filtered.length} shown</p></div>

        {filtered.length ? (
          <div className="mt-4 grid items-start gap-4 xl:grid-cols-2">
            {filtered.map((summary) => {
              const { project } = summary;
              const associatedGoals = goals.filter((goal) => goal.projectId === project.id);
              return (
                <Card key={project.id} className="overflow-hidden">
                  <div className="h-1" style={{ backgroundColor: project.color }} />
                  <CardHeader className="border-b border-border">
                    <div className="flex items-start justify-between gap-4"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><CardTitle className="text-lg">{project.name}</CardTitle><Badge variant={projectStatusVariant(project.status)} className="capitalize">{statusLabel(project.status)}</Badge></div><CardDescription className="mt-2">{project.description || "No description added."}</CardDescription></div><div className="flex items-center gap-1"><Button variant="ghost" size="icon" onClick={() => openEdit(project)} aria-label={`Edit ${project.name}`}><Edit3 /></Button><AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="hover:bg-destructive/8 hover:text-destructive" aria-label={`Delete ${project.name}`}><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete “{project.name}”?</AlertDialogTitle><AlertDialogDescription>Live routine tasks and goals will be unlinked. Historical task snapshots and recorded activity remain unchanged.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep project</AlertDialogCancel><AlertDialogAction destructive onClick={() => deleteProject(project.id)}>Delete project</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></div></div>
                  </CardHeader>
                  <CardContent className="pt-5">
                    <div className="flex items-end justify-between gap-4"><div><p className="text-3xl font-bold tracking-[-0.05em]">{summary.effectiveProgress}%</p><p className="mt-1 text-xs text-muted-foreground">Project progress</p></div><Badge>{project.progressMode === "manual" ? "Manual" : "Linked tasks"}</Badge></div>
                    <Progress value={summary.effectiveProgress} className="mt-4" />

                    <div className="mt-5 grid grid-cols-3 gap-2"><div className="rounded-xl bg-muted/45 p-3"><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Time spent</p><p className="mt-1 text-sm font-semibold">{formatDuration(summary.timeSpentMinutes)}</p></div><div className="rounded-xl bg-muted/45 p-3"><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Completed</p><p className="mt-1 text-sm font-semibold">{summary.completedTasks} / {summary.totalTaskInstances}</p></div><div className="rounded-xl bg-muted/45 p-3"><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">Templates</p><p className="mt-1 text-sm font-semibold">{summary.linkedTemplateCount}</p></div></div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 text-[0.6875rem] text-muted-foreground"><span>{project.category}</span>{associatedGoals.length > 0 && <span>· {associatedGoals.length} linked goal{associatedGoals.length === 1 ? "" : "s"}</span>}{summary.lastActivityAt && <span>· Last activity {new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(summary.lastActivityAt))}</span>}</div>

                    <div className="mt-5 border-t border-border pt-4">
                      <div className="flex items-center justify-between"><div><p className="flex items-center gap-1.5 text-xs font-semibold"><History className="size-3.5" />Activity history</p><p className="mt-0.5 text-[0.625rem] text-muted-foreground">Generated from immutable task snapshots</p></div><Button asChild variant="ghost" size="sm"><Link href="/routines"><Link2 />Link tasks</Link></Button></div>
                      {summary.activities.length ? <div className="mt-3 space-y-2">{summary.activities.slice(0, 4).map((activity) => <div key={activity.instanceId} className="flex items-center gap-3 rounded-xl bg-muted/35 px-3 py-2.5"><span className={cn("grid size-7 shrink-0 place-items-center rounded-lg", activity.status === "completed" ? "bg-success/10 text-success" : activity.status === "in_progress" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>{activity.status === "completed" ? <CheckCircle2 className="size-3.5" /> : activity.status === "paused" ? <PauseCircle className="size-3.5" /> : <ListChecks className="size-3.5" />}</span><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{activity.title}</p><p className="mt-0.5 text-[0.625rem] capitalize text-muted-foreground">{formatDateKey(activity.date, { month: "short", day: "numeric" })} · {statusLabel(activity.status)}</p></div><div className="text-right"><p className="text-xs font-bold">{activity.progress}%</p><p className="text-[0.625rem] text-muted-foreground">{formatDuration(activity.actualDuration)}</p></div></div>)}</div> : <p className="mt-3 rounded-xl bg-muted/30 p-3 text-center text-xs text-muted-foreground">No project activity has been recorded yet.</p>}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="mt-5 flex min-h-[390px] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,rgba(80,80,197,0.1),transparent_50%)]"><div className="max-w-md p-8 text-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Sparkles className="size-6" /></span><h2 className="mt-5 text-xl font-bold">{summaries.length ? "No projects in this filter" : "Create the first project"}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{summaries.length ? "Choose another filter to see your projects." : "Connect routine tasks to a meaningful body of work and follow its progress."}</p>{!summaries.length && <Button className="mt-5" onClick={openCreate}><Plus />Create project</Button>}</div></Card>
        )}
      </div>

      {dialogOpen && <ProjectFormDialog open onOpenChange={setDialogOpen} project={editingProject} onCreate={createProject} onUpdate={updateProject} />}
    </AppShell>
  );
}

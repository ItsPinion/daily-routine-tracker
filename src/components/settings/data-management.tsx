"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  DatabaseBackup,
  Download,
  FileJson,
  HardDrive,
  Info,
  Merge,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAppData } from "@/hooks/use-app-data";
import { toLocalDateKey } from "@/lib/dates";
import { formatBytes } from "@/lib/utils";
import type {
  AppData,
  EntityCollectionName,
  ImportMode,
} from "@/types";

const COLLECTIONS: Array<{ key: EntityCollectionName; label: string }> = [
  { key: "routines", label: "Routines" },
  { key: "routineTasks", label: "Task templates" },
  { key: "routineVersions", label: "Routine versions" },
  { key: "dailyPlans", label: "Daily plans" },
  { key: "dailyTaskInstances", label: "Daily tasks" },
  { key: "dailyLogs", label: "Daily logs" },
  { key: "projects", label: "Projects" },
  { key: "goals", label: "Goals" },
];

interface ImportPreview {
  fileName: string;
  fileSize: number;
  raw: string;
  data: AppData;
  migratedFrom: number | null;
  collisions: Record<EntityCollectionName, number>;
}

function collisionCounts(current: AppData | null, incoming: AppData) {
  const result = {} as Record<EntityCollectionName, number>;
  for (const { key } of COLLECTIONS) {
    const currentIds = new Set((current?.[key] ?? []).map((item) => item.id));
    result[key] = incoming[key].filter((item) => currentIds.has(item.id)).length;
  }
  return result;
}

export function DataManagement() {
  const {
    data,
    status,
    approximateUsage,
    repository,
  } = useAppData();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportTextRef = useRef<HTMLTextAreaElement>(null);
  const exportUrlRef = useRef<string | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [preparedExport, setPreparedExport] = useState<{
    fileName: string;
    json: string;
    url: string;
  } | null>(null);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [clearText, setClearText] = useState("");

  useEffect(() => {
    return () => {
      if (exportUrlRef.current) URL.revokeObjectURL(exportUrlRef.current);
    };
  }, []);

  function exportData() {
    setMessage(null);
    try {
      const json = repository.exportData();
      const blob = new Blob([json], { type: "application/json" });
      if (exportUrlRef.current) URL.revokeObjectURL(exportUrlRef.current);
      const url = URL.createObjectURL(blob);
      const fileName = `routine-tracker-backup-${toLocalDateKey()}.json`;
      exportUrlRef.current = url;
      setPreparedExport({ fileName, json, url });
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setMessage("Backup prepared. If the browser blocked the automatic download, use Download again or View JSON below.");
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Data could not be exported.");
    }
  }

  async function copyPreparedExport() {
    if (!preparedExport) return;
    try {
      await navigator.clipboard.writeText(preparedExport.json);
      setMessage("Backup JSON copied to the clipboard.");
    } catch {
      exportTextRef.current?.focus();
      exportTextRef.current?.select();
      setMessage("Clipboard access is blocked here. The JSON text is selected—use Ctrl/Cmd+C to copy it.");
    }
  }

  async function selectImportFile(file: File | null) {
    setImportError(null);
    setMessage(null);
    setPreview(null);
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setImportError("The selected backup is larger than the 20 MB safety limit.");
      return;
    }
    try {
      const raw = await file.text();
      const validated = repository.validateImport(raw);
      setPreview({
        fileName: file.name,
        fileSize: file.size,
        raw,
        data: validated.data,
        migratedFrom: validated.migratedFrom,
        collisions: collisionCounts(data, validated.data),
      });
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "The selected file is not a valid backup.");
    }
  }

  function commitImport(mode: ImportMode) {
    if (!preview) return;
    setImportError(null);
    try {
      const summary = repository.importData(preview.raw, mode);
      const totalImported = Object.values(summary.importedCounts).reduce((sum, count) => sum + count, 0);
      setMessage(`${mode === "merge" ? "Merged" : "Restored"} ${totalImported} records successfully.`);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "The backup could not be imported. Existing data was not changed.");
    }
  }

  function clearAllData() {
    try {
      repository.clearAllData();
      setMessage("All application data was cleared. A recovery copy was retained locally.");
      setClearText("");
      setClearOpen(false);
      setPreview(null);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Data could not be cleared.");
    }
  }

  const totalRecords = data
    ? COLLECTIONS.reduce((sum, collection) => sum + data[collection.key].length, 0)
    : 0;
  const totalCollisions = preview
    ? Object.values(preview.collisions).reduce((sum, count) => sum + count, 0)
    : 0;

  return (
    <AppShell>
      <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 xl:px-12">
        <header><Badge variant="outline" className="mb-3"><DatabaseBackup className="size-3" />Data management</Badge><h1 className="text-[2rem] font-bold leading-tight tracking-[-0.045em] sm:text-[2.45rem]">Keep your data portable<span className="text-primary">.</span></h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[0.9375rem]">Export a complete local backup, validate one before restoring it, or explicitly clear this browser.</p></header>

        {message && <div role="status" className="mt-5 flex items-start gap-3 rounded-2xl border border-success/20 bg-success/8 p-4 text-sm"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" /><div><p className="font-semibold">Operation complete</p><p className="mt-1 text-muted-foreground">{message}</p></div></div>}
        {importError && <div role="alert" className="mt-5 flex items-start gap-3 rounded-2xl border border-destructive/20 bg-destructive/7 p-4 text-sm"><AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" /><div><p className="font-semibold">Data operation stopped safely</p><p className="mt-1 leading-5 text-muted-foreground">{importError}</p></div></div>}

        {preparedExport && <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-primary/20 bg-primary/[0.045] p-4 sm:flex-row sm:items-center"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><FileJson className="size-5" /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Backup ready</p><p className="mt-1 truncate font-mono text-[0.6875rem] text-muted-foreground">{preparedExport.fileName}</p></div><div className="flex flex-wrap gap-2"><Button asChild size="sm"><a href={preparedExport.url} download={preparedExport.fileName}><Download />Download again</a></Button><Button variant="outline" size="sm" onClick={() => setExportDialogOpen(true)}><FileJson />View JSON</Button></div></div>}

        <section className="mt-6 grid gap-3 sm:grid-cols-3"><Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><HardDrive className="size-4" /></span><div><p className="text-xl font-bold">{formatBytes(approximateUsage)}</p><p className="text-[0.6875rem] text-muted-foreground">Approximate local usage</p></div></CardContent></Card><Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-success/10 text-success"><FileJson className="size-4" /></span><div><p className="text-xl font-bold">{totalRecords}</p><p className="text-[0.6875rem] text-muted-foreground">Stored entity records</p></div></CardContent></Card><Card><CardContent className="flex items-center gap-3 py-4 sm:py-4"><span className="grid size-10 place-items-center rounded-xl bg-warning/10 text-warning-foreground"><ShieldCheck className="size-4" /></span><div><p className="text-xl font-bold">v{data?.schemaVersion ?? "—"}</p><p className="text-[0.6875rem] text-muted-foreground">Storage schema</p></div></CardContent></Card></section>

        <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
          <Card id="export"><CardHeader><span className="mb-3 grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><Download className="size-5" /></span><CardTitle>Export data</CardTitle><CardDescription>Download every routine, plan, task, score, goal, project, version, and setting in one JSON file.</CardDescription></CardHeader><CardContent><div className="rounded-xl bg-muted/35 p-4 text-xs leading-5 text-muted-foreground"><p className="font-semibold text-foreground">Backup filename</p><p className="mt-1 font-mono">routine-tracker-backup-{toLocalDateKey()}.json</p></div><Button className="mt-5 w-full" onClick={exportData} disabled={status !== "ready"}><Download />Export data</Button></CardContent></Card>

          <Card id="import"><CardHeader><span className="mb-3 grid size-11 place-items-center rounded-xl bg-success/10 text-success"><Upload className="size-5" /></span><CardTitle>Import data</CardTitle><CardDescription>Select a JSON backup. Nothing is written until validation passes and you explicitly choose merge or replace.</CardDescription></CardHeader><CardContent><input ref={fileInputRef} id="backup-file" type="file" accept="application/json,.json" className="sr-only" onChange={(event) => void selectImportFile(event.target.files?.[0] ?? null)} /><Button asChild variant="outline" className="w-full"><label htmlFor="backup-file"><FileJson />Choose JSON backup</label></Button><p className="mt-3 text-center text-[0.625rem] text-muted-foreground">Maximum file size: 20 MB</p></CardContent></Card>
        </div>

        {preview && <Card className="mt-4 overflow-hidden border-primary/20"><CardHeader className="border-b border-border bg-primary/[0.035]"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex items-center gap-2"><CardTitle>Validated backup</CardTitle><Badge variant="success"><CheckCircle2 className="size-3" />Safe to review</Badge></div><CardDescription className="mt-1">{preview.fileName} · {formatBytes(preview.fileSize)} · schema v{preview.data.schemaVersion}</CardDescription></div>{preview.migratedFrom !== null && <Badge variant="warning">Will migrate from v{preview.migratedFrom}</Badge>}</div></CardHeader><CardContent className="pt-5"><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{COLLECTIONS.map(({ key, label }) => <div key={key} className="rounded-xl bg-muted/40 p-3"><p className="text-[0.625rem] font-bold uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-1 text-lg font-bold">{preview.data[key].length}</p>{preview.collisions[key] > 0 && <p className="mt-0.5 text-[0.5625rem] text-warning-foreground">{preview.collisions[key]} matching IDs</p>}</div>)}</div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-border p-4"><div className="flex items-center gap-2"><Merge className="size-4 text-primary" /><p className="text-sm font-semibold">Merge with current data</p></div><p className="mt-2 text-xs leading-5 text-muted-foreground">Keep unique current records and add backup records. For {totalCollisions} matching stable IDs, the imported copy is used. The result must pass full validation.</p><AlertDialog><AlertDialogTrigger asChild><Button variant="outline" className="mt-4 w-full" disabled={status !== "ready"}><Merge />Merge data</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Merge this backup?</AlertDialogTitle><AlertDialogDescription>Unique records will be combined. Matching stable IDs use the imported copy. A recovery copy of current data is created first.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => commitImport("merge")}>Merge backup</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></div>
          <div className="rounded-xl border border-destructive/15 p-4"><div className="flex items-center gap-2"><Upload className="size-4 text-destructive" /><p className="text-sm font-semibold">Replace current data</p></div><p className="mt-2 text-xs leading-5 text-muted-foreground">Replace the application document with this validated backup. Current data is retained in a recovery key before replacement.</p><AlertDialog><AlertDialogTrigger asChild><Button variant="destructive" className="mt-4 w-full"><Upload />Replace data</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Replace all current data?</AlertDialogTitle><AlertDialogDescription>This uses the validated backup as the complete application state. A local recovery copy is created first.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction destructive onClick={() => commitImport("replace")}>Replace with backup</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></div></div></CardContent></Card>}

        <Card id="clear" className="mt-4 border-destructive/20"><CardHeader><div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-destructive/8 text-destructive"><Trash2 className="size-5" /></span><div><CardTitle>Clear all data</CardTitle><CardDescription>Remove the active application document from this browser. This action requires typed confirmation and retains a recovery copy.</CardDescription></div></div></CardHeader><CardContent><Button variant="destructive" onClick={() => setClearOpen(true)}><Trash2 />Clear all data</Button></CardContent></Card>

        <Card className="mt-4"><CardContent className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center"><Info className="size-5 shrink-0 text-primary" /><div><p className="text-sm font-semibold">No file leaves this device</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Export uses a browser Blob download. Import validation, migration, merge, replacement, and recovery all run locally.</p></div></CardContent></Card>
      </div>

      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}><DialogContent className="sm:max-w-2xl"><DialogHeader><DialogTitle>Backup JSON</DialogTitle><DialogDescription>Sandboxed previews may block file downloads. Copy this complete validated backup and save it as a .json file if needed.</DialogDescription></DialogHeader><Textarea ref={exportTextRef} readOnly value={preparedExport?.json ?? ""} rows={16} className="font-mono text-[0.6875rem]" onFocus={(event) => event.currentTarget.select()} /><DialogFooter><Button variant="outline" onClick={() => setExportDialogOpen(false)}>Close</Button><Button onClick={() => void copyPreparedExport()}><Copy />Copy JSON</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={clearOpen} onOpenChange={(open) => { setClearOpen(open); if (!open) setClearText(""); }}><DialogContent><DialogHeader><DialogTitle>Clear all application data?</DialogTitle><DialogDescription>A recovery copy will be retained, but the active routines, history, goals, projects, scores, and settings will be reset.</DialogDescription></DialogHeader><div className="rounded-xl bg-destructive/7 p-4 text-sm"><p className="font-semibold text-destructive">Type CLEAR ALL DATA to continue</p><Input aria-label="Clear data confirmation" value={clearText} onChange={(event) => setClearText(event.target.value)} className="mt-3 bg-card" autoComplete="off" /></div><DialogFooter><Button variant="outline" onClick={() => setClearOpen(false)}>Cancel</Button><Button variant="destructive" disabled={clearText !== "CLEAR ALL DATA"} onClick={clearAllData}><Trash2 />Permanently clear active data</Button></DialogFooter></DialogContent></Dialog>
    </AppShell>
  );
}

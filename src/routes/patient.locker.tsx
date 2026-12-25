import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownUp, Download, Eye, FileImage, FileText, Loader2, Search, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/dashboard/parts";
import { EmptyState } from "@/components/patient/DemoNotice";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { documentCategories, type DocumentCategory, type LockerDocument } from "@/data/patient-mock";
import {
  createPatientDocumentUploadFn,
  deletePatientDocumentFn,
  getPatientDocumentSignedUrlFn,
  getPatientDocumentsFn,
} from "@/lib/clinical.server";
import { formatBytes, formatDate } from "@/lib/format";
import { ACCEPT_ATTRIBUTE, mimeTypeFor, validateUpload } from "@/lib/locker";
import { pageMeta } from "@/lib/seo";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type LockerSearch = { q?: string; cat?: DocumentCategory; sort?: "oldest" };

export const Route = createFileRoute("/patient/locker")({
  validateSearch: (search: Record<string, unknown>): LockerSearch => {
    const result: LockerSearch = {};
    const q = search["q"];
    const cat = documentCategories.find((c) => c === search["cat"]);
    if (typeof q === "string" && q.trim()) result.q = q.slice(0, 80);
    if (cat) result.cat = cat;
    if (search["sort"] === "oldest") result.sort = "oldest";
    return result;
  },
  head: () => ({
    meta: pageMeta("Medical locker — Care", "Upload, view, download and delete your prescriptions, reports and scans."),
  }),
  component: LockerPage,
});

function LockerPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [documents, setDocuments] = useState<LockerDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [viewing, setViewing] = useState<LockerDocument | null>(null);
  const [deleting, setDeleting] = useState<LockerDocument | null>(null);

  const load = useCallback(async () => {
    try {
      const docs = await getPatientDocumentsFn();
      setDocuments(docs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const setSearch = (patch: { q?: string; cat?: DocumentCategory | "all"; sort?: "oldest" | "newest" }) => {
    const next: LockerSearch = { ...search };
    if ("q" in patch) {
      if (patch.q) next.q = patch.q;
      else delete next.q;
    }
    if (patch.cat) {
      if (patch.cat === "all") delete next.cat;
      else next.cat = patch.cat;
    }
    if (patch.sort) {
      if (patch.sort === "oldest") next.sort = "oldest";
      else delete next.sort;
    }
    void navigate({ to: ".", search: next, replace: true });
  };

  const term = (search.q ?? "").trim().toLowerCase();
  const shown = documents
    .filter((d) => (!search.cat || d.category === search.cat) && (!term || d.name.toLowerCase().includes(term)))
    .sort((a, b) => (search.sort === "oldest" ? a.uploadedAt.localeCompare(b.uploadedAt) : b.uploadedAt.localeCompare(a.uploadedAt)));

  const download = async (doc: LockerDocument) => {
    const res = await getPatientDocumentSignedUrlFn({ data: { documentId: doc.id, download: true } });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    const link = document.createElement("a");
    link.href = res.url;
    link.download = doc.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    const res = await deletePatientDocumentFn({ data: { documentId: deleting.id } });
    if (!res.ok) {
      toast.error(res.error ?? "Could not delete document.");
      return;
    }
    toast.success(`${deleting.name} deleted`);
    setDeleting(null);
    await load();
  };

  return (
    <>
      <PageHeader
        title="Medical Locker"
        description="Your prescriptions, reports and scans stored privately in Supabase Storage."
        action={
          <Button onClick={() => setUploadOpen(true)}>
            <Upload className="size-4" />
            Upload document
          </Button>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search documents"
            placeholder="Search by file name"
            value={search.q ?? ""}
            onChange={(event) => setSearch({ q: event.target.value })}
            className="h-11 bg-card pl-10"
          />
        </div>
        <Select value={search.cat ?? "all"} onValueChange={(value) => setSearch({ cat: documentCategories.find((c) => c === value) ?? "all" })}>
          <SelectTrigger aria-label="Filter by category" className="h-11 w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {documentCategories.map((category) => (
              <SelectItem key={category} value={category}>{category}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="outline" className="h-11 bg-card" onClick={() => setSearch({ sort: search.sort === "oldest" ? "newest" : "oldest" })}>
          <ArrowDownUp className="size-4" />
          {search.sort === "oldest" ? "Oldest first" : "Newest first"}
        </Button>
      </div>

      {loading ? (
        <Panel>
          <div className="flex h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading your medical locker…
          </div>
        </Panel>
      ) : shown.length === 0 ? (
        <EmptyState>
          {documents.length === 0 ? "Your locker is empty. Upload your first document." : "No documents match your search."}
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {shown.map((doc) => (
            <li key={doc.id} data-testid="locker-document" className="rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  {doc.mimeType === "application/pdf" ? <FileText className="size-5" /> : <FileImage className="size-5" />}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{doc.name}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <StatusBadge tone="teal">{doc.category}</StatusBadge>
                    <span>Uploaded {formatDate(doc.uploadedAt)}</span>
                    <span>· {formatBytes(doc.sizeBytes)}</span>
                  </div>
                </div>
                <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1">
                  <Button variant="outline" size="sm" onClick={() => setViewing(doc)} aria-label={`View ${doc.name}`}>
                    <Eye className="size-4" />View
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => void download(doc)} aria-label={`Download ${doc.name}`}>
                    <Download className="size-4" />Download
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setDeleting(doc)} aria-label={`Delete ${doc.name}`} className="text-destructive hover:text-destructive">
                    <Trash2 className="size-4" />Delete
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <UploadDialog open={uploadOpen} onClose={() => setUploadOpen(false)} onUploaded={load} />
      <ViewDialog document={viewing} onClose={() => setViewing(null)} />

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this document?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.name} will be removed from your locker. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmDelete()}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function UploadDialog({ open, onClose, onUploaded }: { open: boolean; onClose: () => void; onUploaded: () => Promise<void> }) {
  const [category, setCategory] = useState<DocumentCategory>("Prescription");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const close = () => {
    setFile(null);
    setError("");
    onClose();
  };

  const choose = (chosen: File | null) => {
    setFile(chosen);
    setError(chosen ? (validateUpload(chosen) ?? "") : "");
  };

  const upload = async () => {
    if (!file) {
      setError("Choose a file to upload.");
      return;
    }
    const problem = validateUpload(file);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    try {
      const mimeType = mimeTypeFor(file.name, file.type);
      const prep = await createPatientDocumentUploadFn({
        data: { name: file.name, category, mimeType, sizeBytes: file.size },
      });
      if (!prep.ok) {
        setError(prep.error);
        return;
      }

      const supabase = getSupabaseBrowserClient();
      const { error: uploadError } = await supabase.storage
        .from("medical-documents")
        .uploadToSignedUrl(prep.storagePath, prep.token, file, { contentType: mimeType });

      if (uploadError) {
        await deletePatientDocumentFn({ data: { documentId: prep.documentId } }).catch(() => undefined);
        setError(uploadError.message);
        return;
      }

      toast.success(`${file.name} added to your locker`);
      await onUploaded();
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload a document</DialogTitle>
          <DialogDescription>PDF, JPG, JPEG or PNG, up to 10 MB. Stored privately in your encrypted locker.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="upload-category">Category</Label>
            <Select value={category} onValueChange={(value) => setCategory(documentCategories.find((c) => c === value) ?? "Prescription")}>
              <SelectTrigger id="upload-category" className="h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {documentCategories.map((option) => (
                  <SelectItem key={option} value={option}>{option}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="upload-file">File</Label>
            <input
              ref={input}
              id="upload-file"
              type="file"
              accept={ACCEPT_ATTRIBUTE}
              className="sr-only"
              onChange={(event) => choose(event.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed border-input bg-secondary px-4 py-6 text-center text-sm transition-colors hover:border-primary"
            >
              <Upload className="size-5 text-primary" />
              {file ? (
                <span className="max-w-full truncate font-medium">{file.name} · {formatBytes(file.size)}</span>
              ) : (
                <span className="text-muted-foreground">Tap to choose a file</span>
              )}
            </button>
            {error && <p role="alert" className="text-xs font-medium text-destructive">{error}</p>}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={close}>Cancel</Button>
          <Button onClick={() => void upload()} disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            Upload
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ViewDialog({ document, onClose }: { document: LockerDocument | null; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setUrl(null);
    setError("");
    if (!document) return;
    let cancelled = false;
    getPatientDocumentSignedUrlFn({ data: { documentId: document.id } })
      .then((res) => {
        if (cancelled) return;
        if (!res.ok) setError(res.error);
        else setUrl(res.url);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load document.");
      });
    return () => {
      cancelled = true;
    };
  }, [document]);

  return (
    <Dialog open={document !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="truncate pr-6">{document?.name}</DialogTitle>
          <DialogDescription>
            {document?.category} · uploaded {document ? formatDate(document.uploadedAt) : ""}
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <p className="rounded-2xl bg-warning-soft p-4 text-sm text-warning">{error}</p>
        ) : !url ? (
          <div className="flex h-40 items-center justify-center"><Loader2 className="size-6 animate-spin text-primary" /></div>
        ) : document?.mimeType === "application/pdf" ? (
          <iframe src={url} title={document.name} className="h-[60vh] w-full rounded-xl border border-border" />
        ) : (
          <img src={url} alt={document?.name ?? "Document"} className="max-h-[60vh] w-full rounded-xl border border-border object-contain" />
        )}
      </DialogContent>
    </Dialog>
  );
}

import { Chat24Regular, Delete24Regular, Eye24Regular } from "@fluentui/react-icons";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { apiClient } from "../api/client";
import { parseApiDate } from "../lib/formatTime";
import { PDFViewer } from "./PDFViewer";
import { useDeleteDocument } from "../hooks/useDeleteDocument";
import { useDocuments } from "../hooks/useDocuments";
import type { DocumentItem, DocumentPreviewResponse } from "../types";
import { Badge, documentStatusBadgeVariant } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Checkbox } from "./ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Label } from "./ui/label";
import { Skeleton } from "./ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";

function formatAbsoluteIST(iso: string | undefined): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(parseApiDate(iso));
  } catch {
    return iso;
  }
}

function formatRelative(iso: string | undefined): string {
  if (!iso) return "";
  const ts = parseApiDate(iso).getTime();
  if (Number.isNaN(ts)) return "";
  const diffSeconds = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSeconds < 30) return "just now";
  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export interface DocumentListProps {
  /** When set, render this slice instead of fetching all documents (e.g. Library filters). */
  items?: DocumentItem[];
  /** Loading flag when `items` is supplied from a parent query. */
  sourceLoading?: boolean;
}

export function DocumentList({ items, sourceLoading }: DocumentListProps): JSX.Element {
  const navigate = useNavigate();
  const query = useDocuments();
  const data = items !== undefined ? items : query.data;
  const isLoading = items !== undefined ? Boolean(sourceLoading) : query.isLoading;
  const isError = items !== undefined ? false : query.isError;
  const error = query.error;
  const refetch = query.refetch;

  const deleteMutation = useDeleteDocument();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<DocumentItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<string>("");
  const [previewText, setPreviewText] = useState<string>("");
  const [previewTruncated, setPreviewTruncated] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const readySelected = useMemo(() => {
    if (!data) return [];
    return data.filter((d) => selected.has(d.id) && d.status === "ready").map((d) => d.id);
  }, [data, selected]);

  const toggle = (id: string): void => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const chatWithSelected = (): void => {
    if (readySelected.length === 0) return;
    navigate(`/chat?ids=${readySelected.join(",")}`);
  };

  const chatWithSingle = (docId: string): void => {
    navigate(`/chat/${docId}`);
  };

  const confirmDelete = (): void => {
    if (!deleteTarget) return;
    void deleteMutation.mutateAsync(deleteTarget.id).then(() => {
      setSelected((prev) => {
        const n = new Set(prev);
        n.delete(deleteTarget.id);
        return n;
      });
      setDeleteTarget(null);
    });
  };

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const closePreview = (): void => {
    setPreviewOpen(false);
    setPreviewLoading(false);
    setPreviewError(null);
    setPreviewTarget(null);
    setPreviewType("");
    setPreviewText("");
    setPreviewTruncated(false);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  const openPreview = async (doc: DocumentItem): Promise<void> => {
    setPreviewOpen(true);
    setPreviewTarget(doc);
    setPreviewLoading(true);
    setPreviewError(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setPreviewText("");
    setPreviewTruncated(false);
    try {
      const preview = await apiClient.get<DocumentPreviewResponse>(`/documents/${doc.id}/preview`);
      const mode = preview.data.mode;
      const contentType = preview.data.content_type || doc.content_type || "application/octet-stream";
      setPreviewType(contentType);
      if (mode === "text") {
        setPreviewText(preview.data.text ?? "");
        setPreviewTruncated(Boolean(preview.data.truncated));
      } else {
        const response = await apiClient.get<Blob>(`/documents/${doc.id}/file`, { responseType: "blob" });
        const blobType = response.data.type || contentType;
        const url = URL.createObjectURL(new Blob([response.data], { type: blobType }));
        setPreviewUrl(url);
      }
    } catch {
      setPreviewError("Unable to load preview. You can try again in a moment.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const isPdfPreview = previewType.includes("pdf");
  const isImagePreview = previewType.startsWith("image/");
  const isTextPreview = Boolean(previewType) && !isPdfPreview && !isImagePreview;

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="text-foreground">Couldn&apos;t load documents</CardTitle>
          <p className="text-sm text-muted-foreground">{error instanceof Error ? error.message : "Something went wrong."}</p>
        </CardHeader>
        <CardFooter>
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (items !== undefined && items.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No matches</CardTitle>
          <p className="text-sm text-muted-foreground">Try clearing filters or upload from the dashboard.</p>
        </CardHeader>
      </Card>
    );
  }

  if (!data?.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No documents yet</CardTitle>
          <p className="text-sm text-muted-foreground">Upload a file using the dialog above to see it listed here.</p>
        </CardHeader>
      </Card>
    );
  }

  return (
    <>
      <Dialog
        open={previewOpen}
        onOpenChange={(open) => {
          if (!open) closePreview();
        }}
      >
        <DialogContent className="max-h-[85vh] sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate">{previewTarget?.filename ?? "Document preview"}</DialogTitle>
            <DialogDescription>Preview uploaded file content.</DialogDescription>
          </DialogHeader>
          {previewLoading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">Loading preview…</div>
          ) : previewError ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{previewError}</div>
          ) : previewUrl && isPdfPreview ? (
            <PDFViewer fileUrl={previewUrl} />
          ) : previewUrl && isImagePreview ? (
            <div className="max-h-[60vh] overflow-auto rounded border bg-muted/10 p-2">
              <img src={previewUrl} alt={previewTarget?.filename ?? "Preview"} className="mx-auto max-h-[56vh] w-auto rounded object-contain" />
            </div>
          ) : isTextPreview ? (
            <div className="space-y-2 rounded-md border bg-muted/10 p-3">
              <pre className="max-h-[55vh] overflow-auto whitespace-pre-wrap break-words rounded bg-background p-3 text-xs leading-relaxed text-foreground">
                {previewText || "No textual content available for preview."}
              </pre>
              {previewTruncated ? (
                <p className="text-xs text-muted-foreground">Preview is truncated for readability.</p>
              ) : null}
            </div>
          ) : previewUrl ? (
            <div className="space-y-3 rounded-md border p-3">
              <p className="text-sm text-muted-foreground">
                Inline preview is not available for this file type ({previewType || "unknown"}).
              </p>
              <Button asChild variant="outline" size="sm">
                <a href={previewUrl} target="_blank" rel="noreferrer">
                  Open file in new tab
                </a>
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete document?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `You are about to permanently delete “${deleteTarget.filename}” from database, index, and storage. This cannot be undone.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => {
                confirmDelete();
              }}
            >
              Delete
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            Primary actions: preview and chat. Delete remains available with confirmation.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={readySelected.length === 0} onClick={chatWithSelected} className="gap-2">
              <Chat24Regular className="h-4 w-4" />
              Chat with selected ({readySelected.length})
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setSelected(new Set())}>
              Clear selection
            </Button>
          </div>
        </div>
        <TooltipProvider>
          <ul className="premium-scrollbar space-y-2">
          {data.map((doc) => {
            const ready = doc.status === "ready";
            return (
              <li key={doc.id}>
                <Card className="interactive-elevate hover:bg-muted/20">
                  <CardHeader className="space-y-1.5 p-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <Checkbox
                        id={`cb-${doc.id}`}
                        checked={selected.has(doc.id)}
                        onCheckedChange={() => toggle(doc.id)}
                        aria-labelledby={`label-doc-${doc.id}`}
                      />
                      <div className="min-w-0 flex flex-1 items-center gap-2">
                        <Label htmlFor={`cb-${doc.id}`} id={`label-doc-${doc.id}`} className="truncate text-sm font-medium leading-tight">
                            {doc.filename}
                        </Label>
                        <Badge variant={documentStatusBadgeVariant(doc.status)}>{doc.status}</Badge>
                      </div>
                      <div className="ml-auto flex items-center gap-1">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label={`Preview ${doc.filename}`}
                              disabled={previewLoading && previewTarget?.id === doc.id}
                              onClick={() => {
                                void openPreview(doc);
                              }}
                            >
                              <Eye24Regular className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Preview</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            {ready ? (
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8"
                                aria-label="Chat with document"
                                onClick={() => chatWithSingle(doc.id)}
                              >
                                <Chat24Regular className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button size="icon" disabled variant="ghost" className="h-8 w-8" aria-label="Chat unavailable until ready">
                                <Chat24Regular className="h-4 w-4 opacity-40" />
                              </Button>
                            )}
                          </TooltipTrigger>
                          <TooltipContent>
                            {ready ? "Chat" : "Chat available when ready"}
                          </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label={`Delete ${doc.filename}`}
                              disabled={deleteMutation.isPending}
                              onClick={() => setDeleteTarget(doc)}
                            >
                              <Delete24Regular className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Delete (confirmation required)</TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                    <div className="pl-6">
                      {doc.created_at ? (
                        <p className="text-xs text-muted-foreground" title={`Uploaded ${formatAbsoluteIST(doc.created_at)} IST`}>
                          Uploaded {formatRelative(doc.created_at)}
                        </p>
                      ) : null}
                    </div>
                  </CardHeader>
                </Card>
              </li>
            );
          })}
          </ul>
        </TooltipProvider>
      </div>
    </>
  );
}

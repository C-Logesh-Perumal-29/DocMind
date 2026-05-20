import { Chat24Regular, Eye24Regular } from "@fluentui/react-icons";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { apiClient } from "../api/client";
import { parseApiDate } from "../lib/formatTime";
import type { DocumentItem, DocumentPreviewResponse } from "../types";
import { useDocuments } from "../hooks/useDocuments";
import { PDFViewer } from "./PDFViewer";
import { Badge, documentStatusBadgeVariant } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Skeleton } from "./ui/skeleton";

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

export function RecentDocumentsPreview(): JSX.Element {
  const navigate = useNavigate();
  const { data = [], isLoading, isError, error, refetch } = useDocuments();
  const recentDocs = data.slice(0, 5);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<DocumentItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<string>("");
  const [previewText, setPreviewText] = useState<string>("");
  const [previewTruncated, setPreviewTruncated] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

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
      setPreviewError("Unable to load preview. Try again.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const isPdfPreview = previewType.includes("pdf");
  const isImagePreview = previewType.startsWith("image/");
  const isTextPreview = Boolean(previewType) && !isPdfPreview && !isImagePreview;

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
            <DialogDescription>Quick preview from dashboard.</DialogDescription>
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
              {previewTruncated ? <p className="text-xs text-muted-foreground">Preview is truncated for readability.</p> : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Recent documents</CardTitle>
            <CardDescription>Latest uploads and quick actions.</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/collections">View all in Library</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : isError ? (
            <div className="space-y-3">
              <p className="text-sm text-destructive">{error instanceof Error ? error.message : "Could not load recent documents."}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
                Retry
              </Button>
            </div>
          ) : recentDocs.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">No documents yet. Upload your first file to start indexing and chat.</p>
              <Button asChild variant="outline" size="sm">
                <Link to="/collections">Open Library</Link>
              </Button>
            </div>
          ) : (
            <ul className="space-y-2">
              {recentDocs.map((doc) => {
                const ready = doc.status === "ready";
                return (
                  <li key={doc.id} className="flex items-center gap-2 rounded-md border bg-background p-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{doc.filename}</p>
                      <p className="text-xs text-muted-foreground">{doc.created_at ? `Uploaded ${formatRelative(doc.created_at)}` : "Recently uploaded"}</p>
                    </div>
                    <Badge variant={documentStatusBadgeVariant(doc.status)}>{doc.status}</Badge>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Preview ${doc.filename}`} onClick={() => void openPreview(doc)}>
                      <Eye24Regular className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={!ready}
                      aria-label={ready ? "Chat with document" : "Chat available when ready"}
                      onClick={() => navigate(`/chat/${doc.id}`)}
                    >
                      <Chat24Regular className={`h-4 w-4 ${ready ? "" : "opacity-40"}`} />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
        <CardFooter>
          <p className="text-xs text-muted-foreground">Use Library for full filtering, selection, and document management.</p>
        </CardFooter>
      </Card>
    </>
  );
}

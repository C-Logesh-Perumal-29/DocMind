import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Chat24Regular, Eye24Regular } from "@fluentui/react-icons";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";
import { parseApiDate } from "../lib/formatTime";
import { useDocuments } from "../hooks/useDocuments";
import { PDFViewer } from "./PDFViewer";
import { Badge, documentStatusBadgeVariant } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Skeleton } from "./ui/skeleton";
function formatRelative(iso) {
    if (!iso)
        return "";
    const ts = parseApiDate(iso).getTime();
    if (Number.isNaN(ts))
        return "";
    const diffSeconds = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSeconds < 30)
        return "just now";
    if (diffSeconds < 60)
        return `${diffSeconds}s ago`;
    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60)
        return `${diffMinutes}m ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24)
        return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
}
export function RecentDocumentsPreview() {
    const navigate = useNavigate();
    const { data = [], isLoading, isError, error, refetch } = useDocuments();
    const recentDocs = data.slice(0, 5);
    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewTarget, setPreviewTarget] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [previewType, setPreviewType] = useState("");
    const [previewText, setPreviewText] = useState("");
    const [previewTruncated, setPreviewTruncated] = useState(false);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState(null);
    const closePreview = () => {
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
    const openPreview = async (doc) => {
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
            const preview = await apiClient.get(`/documents/${doc.id}/preview`);
            const mode = preview.data.mode;
            const contentType = preview.data.content_type || doc.content_type || "application/octet-stream";
            setPreviewType(contentType);
            if (mode === "text") {
                setPreviewText(preview.data.text ?? "");
                setPreviewTruncated(Boolean(preview.data.truncated));
            }
            else {
                const response = await apiClient.get(`/documents/${doc.id}/file`, { responseType: "blob" });
                const blobType = response.data.type || contentType;
                const url = URL.createObjectURL(new Blob([response.data], { type: blobType }));
                setPreviewUrl(url);
            }
        }
        catch {
            setPreviewError("Unable to load preview. Try again.");
        }
        finally {
            setPreviewLoading(false);
        }
    };
    const isPdfPreview = previewType.includes("pdf");
    const isImagePreview = previewType.startsWith("image/");
    const isTextPreview = Boolean(previewType) && !isPdfPreview && !isImagePreview;
    return (_jsxs(_Fragment, { children: [_jsx(Dialog, { open: previewOpen, onOpenChange: (open) => {
                    if (!open)
                        closePreview();
                }, children: _jsxs(DialogContent, { className: "max-h-[85vh] sm:max-w-3xl", children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { className: "truncate", children: previewTarget?.filename ?? "Document preview" }), _jsx(DialogDescription, { children: "Quick preview from dashboard." })] }), previewLoading ? (_jsx("div", { className: "py-10 text-center text-sm text-muted-foreground", children: "Loading preview\u2026" })) : previewError ? (_jsx("div", { className: "rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive", children: previewError })) : previewUrl && isPdfPreview ? (_jsx(PDFViewer, { fileUrl: previewUrl })) : previewUrl && isImagePreview ? (_jsx("div", { className: "max-h-[60vh] overflow-auto rounded border bg-muted/10 p-2", children: _jsx("img", { src: previewUrl, alt: previewTarget?.filename ?? "Preview", className: "mx-auto max-h-[56vh] w-auto rounded object-contain" }) })) : isTextPreview ? (_jsxs("div", { className: "space-y-2 rounded-md border bg-muted/10 p-3", children: [_jsx("pre", { className: "max-h-[55vh] overflow-auto whitespace-pre-wrap break-words rounded bg-background p-3 text-xs leading-relaxed text-foreground", children: previewText || "No textual content available for preview." }), previewTruncated ? _jsx("p", { className: "text-xs text-muted-foreground", children: "Preview is truncated for readability." }) : null] })) : null] }) }), _jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row items-center justify-between gap-3 space-y-0", children: [_jsxs("div", { children: [_jsx(CardTitle, { children: "Recent documents" }), _jsx(CardDescription, { children: "Latest uploads and quick actions." })] }), _jsx(Button, { asChild: true, variant: "outline", size: "sm", children: _jsx(Link, { to: "/collections", children: "View all in Library" }) })] }), _jsx(CardContent, { children: isLoading ? (_jsxs("div", { className: "space-y-2", children: [_jsx(Skeleton, { className: "h-12 w-full" }), _jsx(Skeleton, { className: "h-12 w-full" }), _jsx(Skeleton, { className: "h-12 w-full" })] })) : isError ? (_jsxs("div", { className: "space-y-3", children: [_jsx("p", { className: "text-sm text-destructive", children: error instanceof Error ? error.message : "Could not load recent documents." }), _jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: () => refetch(), children: "Retry" })] })) : recentDocs.length === 0 ? (_jsxs("div", { className: "space-y-3", children: [_jsx("p", { className: "text-sm text-muted-foreground", children: "No documents yet. Upload your first file to start indexing and chat." }), _jsx(Button, { asChild: true, variant: "outline", size: "sm", children: _jsx(Link, { to: "/collections", children: "Open Library" }) })] })) : (_jsx("ul", { className: "space-y-2", children: recentDocs.map((doc) => {
                                const ready = doc.status === "ready";
                                return (_jsxs("li", { className: "flex items-center gap-2 rounded-md border bg-background p-2", children: [_jsxs("div", { className: "min-w-0 flex-1", children: [_jsx("p", { className: "truncate text-sm font-medium", children: doc.filename }), _jsx("p", { className: "text-xs text-muted-foreground", children: doc.created_at ? `Uploaded ${formatRelative(doc.created_at)}` : "Recently uploaded" })] }), _jsx(Badge, { variant: documentStatusBadgeVariant(doc.status), children: doc.status }), _jsx(Button, { type: "button", variant: "ghost", size: "icon", "aria-label": `Preview ${doc.filename}`, onClick: () => void openPreview(doc), children: _jsx(Eye24Regular, { className: "h-4 w-4" }) }), _jsx(Button, { type: "button", variant: "ghost", size: "icon", disabled: !ready, "aria-label": ready ? "Chat with document" : "Chat available when ready", onClick: () => navigate(`/chat/${doc.id}`), children: _jsx(Chat24Regular, { className: `h-4 w-4 ${ready ? "" : "opacity-40"}` }) })] }, doc.id));
                            }) })) }), _jsx(CardFooter, { children: _jsx("p", { className: "text-xs text-muted-foreground", children: "Use Library for full filtering, selection, and document management." }) })] })] }));
}

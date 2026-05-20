import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Chat24Regular, Delete24Regular, Eye24Regular } from "@fluentui/react-icons";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";
import { parseApiDate } from "../lib/formatTime";
import { PDFViewer } from "./PDFViewer";
import { useDeleteDocument } from "../hooks/useDeleteDocument";
import { useDocuments } from "../hooks/useDocuments";
import { Badge, documentStatusBadgeVariant } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Checkbox } from "./ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Label } from "./ui/label";
import { Skeleton } from "./ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, } from "./ui/alert-dialog";
function formatAbsoluteIST(iso) {
    if (!iso)
        return "";
    try {
        return new Intl.DateTimeFormat("en-IN", {
            timeZone: "Asia/Kolkata",
            dateStyle: "medium",
            timeStyle: "short",
        }).format(parseApiDate(iso));
    }
    catch {
        return iso;
    }
}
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
export function DocumentList({ items, sourceLoading }) {
    const navigate = useNavigate();
    const query = useDocuments();
    const data = items !== undefined ? items : query.data;
    const isLoading = items !== undefined ? Boolean(sourceLoading) : query.isLoading;
    const isError = items !== undefined ? false : query.isError;
    const error = query.error;
    const refetch = query.refetch;
    const deleteMutation = useDeleteDocument();
    const [selected, setSelected] = useState(() => new Set());
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewTarget, setPreviewTarget] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [previewType, setPreviewType] = useState("");
    const [previewText, setPreviewText] = useState("");
    const [previewTruncated, setPreviewTruncated] = useState(false);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState(null);
    const readySelected = useMemo(() => {
        if (!data)
            return [];
        return data.filter((d) => selected.has(d.id) && d.status === "ready").map((d) => d.id);
    }, [data, selected]);
    const toggle = (id) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id))
                next.delete(id);
            else
                next.add(id);
            return next;
        });
    };
    const chatWithSelected = () => {
        if (readySelected.length === 0)
            return;
        navigate(`/chat?ids=${readySelected.join(",")}`);
    };
    const chatWithSingle = (docId) => {
        navigate(`/chat/${docId}`);
    };
    const confirmDelete = () => {
        if (!deleteTarget)
            return;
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
            setPreviewError("Unable to load preview. You can try again in a moment.");
        }
        finally {
            setPreviewLoading(false);
        }
    };
    const isPdfPreview = previewType.includes("pdf");
    const isImagePreview = previewType.startsWith("image/");
    const isTextPreview = Boolean(previewType) && !isPdfPreview && !isImagePreview;
    if (isLoading) {
        return (_jsxs("div", { className: "space-y-3", children: [_jsx(Skeleton, { className: "h-24 w-full" }), _jsx(Skeleton, { className: "h-24 w-full" }), _jsx(Skeleton, { className: "h-24 w-full" })] }));
    }
    if (isError) {
        return (_jsxs(Card, { className: "border-destructive/50", children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { className: "text-foreground", children: "Couldn't load documents" }), _jsx("p", { className: "text-sm text-muted-foreground", children: error instanceof Error ? error.message : "Something went wrong." })] }), _jsx(CardFooter, { children: _jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: () => refetch(), children: "Try again" }) })] }));
    }
    if (items !== undefined && items.length === 0) {
        return (_jsx(Card, { children: _jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "No matches" }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Try clearing filters or upload from the dashboard." })] }) }));
    }
    if (!data?.length) {
        return (_jsx(Card, { children: _jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "No documents yet" }), _jsx("p", { className: "text-sm text-muted-foreground", children: "Upload a file using the dialog above to see it listed here." })] }) }));
    }
    return (_jsxs(_Fragment, { children: [_jsx(Dialog, { open: previewOpen, onOpenChange: (open) => {
                    if (!open)
                        closePreview();
                }, children: _jsxs(DialogContent, { className: "max-h-[85vh] sm:max-w-3xl", children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { className: "truncate", children: previewTarget?.filename ?? "Document preview" }), _jsx(DialogDescription, { children: "Preview uploaded file content." })] }), previewLoading ? (_jsx("div", { className: "py-10 text-center text-sm text-muted-foreground", children: "Loading preview\u2026" })) : previewError ? (_jsx("div", { className: "rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive", children: previewError })) : previewUrl && isPdfPreview ? (_jsx(PDFViewer, { fileUrl: previewUrl })) : previewUrl && isImagePreview ? (_jsx("div", { className: "max-h-[60vh] overflow-auto rounded border bg-muted/10 p-2", children: _jsx("img", { src: previewUrl, alt: previewTarget?.filename ?? "Preview", className: "mx-auto max-h-[56vh] w-auto rounded object-contain" }) })) : isTextPreview ? (_jsxs("div", { className: "space-y-2 rounded-md border bg-muted/10 p-3", children: [_jsx("pre", { className: "max-h-[55vh] overflow-auto whitespace-pre-wrap break-words rounded bg-background p-3 text-xs leading-relaxed text-foreground", children: previewText || "No textual content available for preview." }), previewTruncated ? (_jsx("p", { className: "text-xs text-muted-foreground", children: "Preview is truncated for readability." })) : null] })) : previewUrl ? (_jsxs("div", { className: "space-y-3 rounded-md border p-3", children: [_jsxs("p", { className: "text-sm text-muted-foreground", children: ["Inline preview is not available for this file type (", previewType || "unknown", ")."] }), _jsx(Button, { asChild: true, variant: "outline", size: "sm", children: _jsx("a", { href: previewUrl, target: "_blank", rel: "noreferrer", children: "Open file in new tab" }) })] })) : null] }) }), _jsx(AlertDialog, { open: deleteTarget !== null, onOpenChange: (open) => !open && setDeleteTarget(null), children: _jsxs(AlertDialogContent, { children: [_jsxs(AlertDialogHeader, { children: [_jsx(AlertDialogTitle, { children: "Delete document?" }), _jsx(AlertDialogDescription, { children: deleteTarget
                                        ? `You are about to permanently delete “${deleteTarget.filename}” from database, index, and storage. This cannot be undone.`
                                        : null })] }), _jsxs(AlertDialogFooter, { children: [_jsx(AlertDialogCancel, { children: "Cancel" }), _jsx(Button, { variant: "destructive", disabled: deleteMutation.isPending, onClick: () => {
                                        confirmDelete();
                                    }, children: "Delete" })] })] }) }), _jsxs("div", { className: "space-y-3", children: [_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [_jsx("p", { className: "text-sm text-muted-foreground", children: "Primary actions: preview and chat. Delete remains available with confirmation." }), _jsxs("div", { className: "flex flex-wrap gap-2", children: [_jsxs(Button, { type: "button", size: "sm", disabled: readySelected.length === 0, onClick: chatWithSelected, className: "gap-2", children: [_jsx(Chat24Regular, { className: "h-4 w-4" }), "Chat with selected (", readySelected.length, ")"] }), _jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: () => setSelected(new Set()), children: "Clear selection" })] })] }), _jsx(TooltipProvider, { children: _jsx("ul", { className: "premium-scrollbar space-y-2", children: data.map((doc) => {
                                const ready = doc.status === "ready";
                                return (_jsx("li", { children: _jsx(Card, { className: "interactive-elevate hover:bg-muted/20", children: _jsxs(CardHeader, { className: "space-y-1.5 p-3", children: [_jsxs("div", { className: "flex min-w-0 items-center gap-2", children: [_jsx(Checkbox, { id: `cb-${doc.id}`, checked: selected.has(doc.id), onCheckedChange: () => toggle(doc.id), "aria-labelledby": `label-doc-${doc.id}` }), _jsxs("div", { className: "min-w-0 flex flex-1 items-center gap-2", children: [_jsx(Label, { htmlFor: `cb-${doc.id}`, id: `label-doc-${doc.id}`, className: "truncate text-sm font-medium leading-tight", children: doc.filename }), _jsx(Badge, { variant: documentStatusBadgeVariant(doc.status), children: doc.status })] }), _jsxs("div", { className: "ml-auto flex items-center gap-1", children: [_jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(Button, { type: "button", variant: "ghost", size: "icon", className: "h-8 w-8", "aria-label": `Preview ${doc.filename}`, disabled: previewLoading && previewTarget?.id === doc.id, onClick: () => {
                                                                                    void openPreview(doc);
                                                                                }, children: _jsx(Eye24Regular, { className: "h-4 w-4" }) }) }), _jsx(TooltipContent, { children: "Preview" })] }), _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: ready ? (_jsx(Button, { type: "button", size: "icon", variant: "ghost", className: "h-8 w-8", "aria-label": "Chat with document", onClick: () => chatWithSingle(doc.id), children: _jsx(Chat24Regular, { className: "h-4 w-4" }) })) : (_jsx(Button, { size: "icon", disabled: true, variant: "ghost", className: "h-8 w-8", "aria-label": "Chat unavailable until ready", children: _jsx(Chat24Regular, { className: "h-4 w-4 opacity-40" }) })) }), _jsx(TooltipContent, { children: ready ? "Chat" : "Chat available when ready" })] }), _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(Button, { type: "button", variant: "ghost", size: "icon", className: "h-8 w-8", "aria-label": `Delete ${doc.filename}`, disabled: deleteMutation.isPending, onClick: () => setDeleteTarget(doc), children: _jsx(Delete24Regular, { className: "h-4 w-4" }) }) }), _jsx(TooltipContent, { children: "Delete (confirmation required)" })] })] })] }), _jsx("div", { className: "pl-6", children: doc.created_at ? (_jsxs("p", { className: "text-xs text-muted-foreground", title: `Uploaded ${formatAbsoluteIST(doc.created_at)} IST`, children: ["Uploaded ", formatRelative(doc.created_at)] })) : null })] }) }) }, doc.id));
                            }) }) })] })] }));
}

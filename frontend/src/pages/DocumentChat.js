import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ArrowUpload24Regular, DocumentRegular, ImageRegular } from "@fluentui/react-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { apiClient } from "../api/client";
import { ChatWindow, mapSessionApiToView } from "../components/ChatWindow";
import { DocumentUpload } from "../components/DocumentUpload";
import { Button } from "../components/ui/button";
import { Checkbox } from "../components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { useDocuments } from "../hooks/useDocuments";
function docIcon(contentType) {
    if (contentType.startsWith("image/")) {
        return _jsx(ImageRegular, { className: "h-4 w-4 shrink-0 text-muted-foreground", "aria-hidden": true });
    }
    return _jsx(DocumentRegular, { className: "h-4 w-4 shrink-0 text-muted-foreground", "aria-hidden": true });
}
export function DocumentChat() {
    const { documentId } = useParams();
    const [searchParams] = useSearchParams();
    const idsParam = searchParams.get("ids");
    const queryClient = useQueryClient();
    const { data: allDocs, isLoading: docsLoading } = useDocuments();
    const [selectedIds, setSelectedIds] = useState([]);
    const [sessionId, setSessionId] = useState(null);
    const [prefetchedMessages, setPrefetchedMessages] = useState([]);
    const [chatLayoutKey, setChatLayoutKey] = useState(0);
    const [uploadOpen, setUploadOpen] = useState(false);
    const [sessionError, setSessionError] = useState(null);
    const urlSeedIds = useMemo(() => {
        if (documentId)
            return [documentId];
        if (idsParam)
            return idsParam.split(",").map((x) => x.trim()).filter(Boolean);
        return [];
    }, [documentId, idsParam]);
    useEffect(() => {
        if (urlSeedIds.length === 0)
            return;
        setSelectedIds((prev) => (prev.length === 0 ? urlSeedIds : prev));
    }, [urlSeedIds]);
    // Exclude failed documents from the chat corpus list and from the active selection.
    useEffect(() => {
        if (!allDocs?.length)
            return;
        const allowedIds = new Set(allDocs.filter((d) => d.status !== "failed").map((d) => d.id));
        setSelectedIds((prev) => {
            const next = prev.filter((id) => allowedIds.has(id));
            if (next.length === prev.length)
                return prev;
            setSessionId(null);
            setPrefetchedMessages([]);
            setChatLayoutKey((k) => k + 1);
            return next;
        });
    }, [allDocs]);
    const { data: sessions, isLoading: sessionsLoading, isError: sessionsError, refetch: refetchSessions } = useQuery({
        queryKey: ["chat-sessions"],
        queryFn: async () => {
            const res = await apiClient.get("/chat/sessions");
            return res.data;
        },
    });
    const toggleDoc = useCallback((id, checked) => {
        setSelectedIds((prev) => {
            if (checked)
                return prev.includes(id) ? prev : [...prev, id];
            return prev.filter((x) => x !== id);
        });
        setSessionId(null);
        setChatLayoutKey((k) => k + 1);
        setPrefetchedMessages([]);
    }, []);
    const newChat = useCallback(() => {
        setSessionId(null);
        setPrefetchedMessages(mapSessionApiToView({ messages: [] }));
        setChatLayoutKey((k) => k + 1);
    }, []);
    const openSession = useCallback(async (sess) => {
        setSessionError(null);
        try {
            const res = await apiClient.get(`/chat/sessions/${sess.id}/messages`);
            setSessionId(sess.id);
            if (sess.document_ids?.length) {
                setSelectedIds(sess.document_ids);
            }
            setPrefetchedMessages(mapSessionApiToView(res.data));
            setChatLayoutKey((k) => k + 1);
        }
        catch {
            setSessionError("Could not open that chat right now. Please retry.");
        }
    }, []);
    const onSessionCreated = useCallback((s) => {
        setSessionId(s.id);
        void queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
    }, [queryClient]);
    const deleteSession = useCallback(async (e, id) => {
        e.stopPropagation();
        try {
            setSessionError(null);
            await apiClient.delete(`/chat/sessions/${id}`);
            await queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
            if (sessionId === id) {
                setSessionId(null);
                setPrefetchedMessages([]);
                setChatLayoutKey((k) => k + 1);
            }
        }
        catch {
            setSessionError("Could not delete chat session. Please retry.");
        }
    }, [queryClient, sessionId]);
    // Intentionally no document preview in the chat screen.
    const readyList = selectedIds.map((id) => allDocs?.find((d) => d.id === id));
    const allReady = readyList.length > 0 && readyList.every((d) => d?.status === "ready");
    return (_jsxs("div", { className: "mx-auto flex h-[calc(100vh-5.25rem)] max-w-[100rem] flex-col gap-4 p-4 md:flex-row md:gap-6 md:p-6", children: [_jsxs("aside", { className: "glass-panel flex w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-white/60 p-3 md:w-80 md:border-white/60 md:pr-3 dark:border-white/20", children: [_jsxs("div", { className: "flex shrink-0 items-center justify-between gap-2 pb-3", children: [_jsx("h2", { className: "text-lg font-semibold", children: "Documents" }), _jsxs(Dialog, { open: uploadOpen, onOpenChange: setUploadOpen, children: [_jsx(DialogTrigger, { asChild: true, children: _jsx(Button, { type: "button", size: "icon", variant: "outline", "aria-label": "Upload document", children: _jsx(ArrowUpload24Regular, { className: "h-5 w-5" }) }) }), _jsxs(DialogContent, { className: "sm:max-w-lg", children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: "Upload document" }), _jsx(DialogDescription, { children: "Drag and drop or pick a file. Ingestion runs in the background." })] }), _jsx(DocumentUpload, { onUploaded: () => setUploadOpen(false) })] })] })] }), _jsx("div", { className: "mb-3 flex shrink-0 flex-wrap gap-2", children: _jsx(Button, { type: "button", size: "sm", variant: "secondary", disabled: selectedIds.length === 0, onClick: () => void newChat(), children: "New chat" }) }), sessionError ? (_jsx("div", { className: "mb-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2", children: _jsx("p", { className: "text-sm text-destructive", children: sessionError }) })) : null, _jsxs("div", { className: "mb-3 min-h-0", children: [_jsx("p", { className: "mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground", children: "Chats" }), _jsx("div", { className: "premium-scrollbar max-h-32 space-y-1 overflow-y-auto rounded-xl border bg-muted/20 p-2", children: sessionsLoading ? (_jsx("p", { className: "text-sm text-muted-foreground", children: "Loading\u2026" })) : sessionsError ? (_jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-sm text-destructive", children: "Could not load saved chats." }), _jsx(Button, { type: "button", size: "sm", variant: "outline", onClick: () => void refetchSessions(), children: "Retry" })] })) : !sessions?.length ? (_jsx("p", { className: "text-sm text-muted-foreground", children: "No saved chats yet." })) : (sessions.map((s) => (_jsxs("div", { className: `flex items-center gap-1 rounded px-1 py-0.5 hover:bg-muted/80 ${sessionId === s.id ? "bg-muted font-medium" : ""}`, children: [_jsx("button", { type: "button", className: "min-w-0 flex-1 truncate px-1 py-1 text-left text-sm", onClick: () => void openSession(s), children: s.title?.trim() || `Chat ${s.id.slice(0, 8)}…` }), _jsx("button", { type: "button", className: "shrink-0 rounded px-1.5 py-1 text-muted-foreground hover:bg-destructive/15 hover:text-destructive", "aria-label": "Delete chat", onClick: (e) => void deleteSession(e, s.id), children: "\u00D7" })] }, s.id)))) })] }), _jsxs("div", { className: "min-h-0 flex-1", children: [_jsx("p", { className: "mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground", children: "Corpus" }), _jsx("div", { className: "premium-scrollbar max-h-[22rem] overflow-y-auto pr-1 md:max-h-[calc(100vh-24rem)]", children: docsLoading ? (_jsx("p", { className: "text-sm text-muted-foreground", children: "Loading documents\u2026" })) : !allDocs?.length ? (_jsx("p", { className: "text-sm text-muted-foreground", children: "No documents yet. Upload to get started." })) : (_jsx("ul", { className: "space-y-1", children: allDocs
                                        .filter((doc) => doc.status !== "failed")
                                        .map((doc) => (_jsx("li", { children: _jsxs("label", { className: "flex cursor-pointer items-center gap-2 rounded-md border border-transparent px-2 py-1.5 hover:bg-muted/50", children: [_jsx(Checkbox, { checked: selectedIds.includes(doc.id), onCheckedChange: (v) => toggleDoc(doc.id, v === true), "aria-label": `Select ${doc.filename}` }), docIcon(doc.content_type), _jsxs("span", { className: "min-w-0 flex-1 truncate text-sm leading-tight", children: [doc.filename, _jsxs("span", { className: "ml-1 shrink-0 whitespace-nowrap text-xs text-muted-foreground", children: ["(", doc.status, ")"] })] })] }) }, doc.id))) })) })] })] }), _jsxs("div", { className: "flex min-h-0 min-w-0 flex-1 flex-col", children: [_jsxs("div", { className: "mb-2 shrink-0", children: [_jsx("h1", { className: "hero-gradient-text text-2xl font-bold tracking-tight", children: "Chat" }), !allReady && selectedIds.length > 0 ? (_jsxs("p", { className: "text-sm text-amber-800 dark:text-amber-200", children: ["Chat works best when every selected document is ", _jsx("span", { className: "font-medium", children: "ready" }), "."] })) : null] }), _jsx("div", { className: "min-h-0 flex-1", children: _jsx(ChatWindow, { documentIds: selectedIds, sessionId: sessionId, initialMessages: prefetchedMessages, onSessionCreated: onSessionCreated }, chatLayoutKey) })] })] }));
}

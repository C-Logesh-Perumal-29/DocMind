import { ArrowUpload24Regular, DocumentRegular, ImageRegular } from "@fluentui/react-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";

import { apiClient } from "../api/client";
import { ChatWindow, mapSessionApiToView } from "../components/ChatWindow";
import { DocumentUpload } from "../components/DocumentUpload";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Checkbox } from "../components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { useDocuments } from "../hooks/useDocuments";
import type { ChatMessagesApiResponse, ChatSessionListItem } from "../types";
import type { ChatMessageView } from "../components/MessageBubble";

function docIcon(contentType: string): JSX.Element {
  if (contentType.startsWith("image/")) {
    return <ImageRegular className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />;
  }
  return <DocumentRegular className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />;
}

export function DocumentChat(): JSX.Element {
  const { documentId } = useParams();
  const [searchParams] = useSearchParams();
  const idsParam = searchParams.get("ids");

  const queryClient = useQueryClient();
  const { data: allDocs, isLoading: docsLoading } = useDocuments();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [prefetchedMessages, setPrefetchedMessages] = useState<ChatMessageView[]>([]);
  const [chatLayoutKey, setChatLayoutKey] = useState(0);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const urlSeedIds = useMemo(() => {
    if (documentId) return [documentId];
    if (idsParam) return idsParam.split(",").map((x) => x.trim()).filter(Boolean);
    return [];
  }, [documentId, idsParam]);

  useEffect(() => {
    if (urlSeedIds.length === 0) return;
    setSelectedIds((prev) => (prev.length === 0 ? urlSeedIds : prev));
  }, [urlSeedIds]);

  // Exclude failed documents from the chat corpus list and from the active selection.
  useEffect(() => {
    if (!allDocs?.length) return;
    const allowedIds = new Set(allDocs.filter((d) => d.status !== "failed").map((d) => d.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => allowedIds.has(id));
      if (next.length === prev.length) return prev;
      setSessionId(null);
      setPrefetchedMessages([]);
      setChatLayoutKey((k) => k + 1);
      return next;
    });
  }, [allDocs]);

  const { data: sessions, isLoading: sessionsLoading, isError: sessionsError, refetch: refetchSessions } = useQuery({
    queryKey: ["chat-sessions"],
    queryFn: async (): Promise<ChatSessionListItem[]> => {
      const res = await apiClient.get<ChatSessionListItem[]>("/chat/sessions");
      return res.data;
    },
  });

  const toggleDoc = useCallback((id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      if (checked) return prev.includes(id) ? prev : [...prev, id];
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

  const openSession = useCallback(async (sess: ChatSessionListItem) => {
    setSessionError(null);
    try {
      const res = await apiClient.get<ChatMessagesApiResponse>(`/chat/sessions/${sess.id}/messages`);
      setSessionId(sess.id);
      if (sess.document_ids?.length) {
        setSelectedIds(sess.document_ids);
      }
      setPrefetchedMessages(mapSessionApiToView(res.data));
      setChatLayoutKey((k) => k + 1);
    } catch {
      setSessionError("Could not open that chat right now. Please retry.");
    }
  }, []);

  const onSessionCreated = useCallback(
    (s: ChatSessionListItem) => {
      setSessionId(s.id);
      void queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
    },
    [queryClient],
  );

  const deleteSession = useCallback(
    async (e: React.MouseEvent, id: string) => {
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
      } catch {
        setSessionError("Could not delete chat session. Please retry.");
      }
    },
    [queryClient, sessionId],
  );

  // Intentionally no document preview in the chat screen.

  const readyList = selectedIds.map((id) => allDocs?.find((d) => d.id === id));
  const allReady = readyList.length > 0 && readyList.every((d) => d?.status === "ready");

  return (
    <div className="mx-auto flex h-[calc(100vh-5.25rem)] max-w-[100rem] flex-col gap-4 p-4 md:flex-row md:gap-6 md:p-6">
      <aside className="glass-panel flex w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-white/60 p-3 md:w-80 md:border-white/60 md:pr-3 dark:border-white/20">
        <div className="flex shrink-0 items-center justify-between gap-2 pb-3">
          <h2 className="text-lg font-semibold">Documents</h2>
          <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
            <DialogTrigger asChild>
              <Button type="button" size="icon" variant="outline" aria-label="Upload document">
                <ArrowUpload24Regular className="h-5 w-5" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Upload document</DialogTitle>
                <DialogDescription>Drag and drop or pick a file. Ingestion runs in the background.</DialogDescription>
              </DialogHeader>
              <DocumentUpload onUploaded={() => setUploadOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>

        <div className="mb-3 flex shrink-0 flex-wrap gap-2">
          <Button type="button" size="sm" variant="secondary" disabled={selectedIds.length === 0} onClick={() => void newChat()}>
            New chat
          </Button>
        </div>
        {sessionError ? (
          <div className="mb-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2">
            <p className="text-sm text-destructive">{sessionError}</p>
          </div>
        ) : null}

        <div className="mb-3 min-h-0">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Chats</p>
          <div className="premium-scrollbar max-h-32 space-y-1 overflow-y-auto rounded-xl border bg-muted/20 p-2">
            {sessionsLoading ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : sessionsError ? (
              <div className="space-y-2">
                <p className="text-sm text-destructive">Could not load saved chats.</p>
                <Button type="button" size="sm" variant="outline" onClick={() => void refetchSessions()}>
                  Retry
                </Button>
              </div>
            ) : !sessions?.length ? (
              <p className="text-sm text-muted-foreground">No saved chats yet.</p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-center gap-1 rounded px-1 py-0.5 hover:bg-muted/80 ${
                    sessionId === s.id ? "bg-muted font-medium" : ""
                  }`}
                >
                  <button
                    type="button"
                    className="min-w-0 flex-1 truncate px-1 py-1 text-left text-sm"
                    onClick={() => void openSession(s)}
                  >
                    {s.title?.trim() || `Chat ${s.id.slice(0, 8)}…`}
                  </button>
                  <button
                    type="button"
                    className="shrink-0 rounded px-1.5 py-1 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                    aria-label="Delete chat"
                    onClick={(e) => void deleteSession(e, s.id)}
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="min-h-0 flex-1">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Corpus</p>
          <div className="premium-scrollbar max-h-[22rem] overflow-y-auto pr-1 md:max-h-[calc(100vh-24rem)]">
            {docsLoading ? (
              <p className="text-sm text-muted-foreground">Loading documents…</p>
            ) : !allDocs?.length ? (
              <p className="text-sm text-muted-foreground">No documents yet. Upload to get started.</p>
            ) : (
              <ul className="space-y-1">
                {allDocs
                  .filter((doc) => doc.status !== "failed")
                  .map((doc) => (
                  <li key={doc.id}>
                    <label className="flex cursor-pointer items-center gap-2 rounded-md border border-transparent px-2 py-1.5 hover:bg-muted/50">
                      <Checkbox
                        checked={selectedIds.includes(doc.id)}
                        onCheckedChange={(v) => toggleDoc(doc.id, v === true)}
                        aria-label={`Select ${doc.filename}`}
                      />
                      {docIcon(doc.content_type)}
                      <span className="min-w-0 flex-1 truncate text-sm leading-tight">
                        {doc.filename}
                        <span className="ml-1 shrink-0 whitespace-nowrap text-xs text-muted-foreground">({doc.status})</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="mb-2 shrink-0">
          <h1 className="hero-gradient-text text-2xl font-bold tracking-tight">Chat</h1>
          {!allReady && selectedIds.length > 0 ? (
            <p className="text-sm text-amber-800 dark:text-amber-200">
              Chat works best when every selected document is <span className="font-medium">ready</span>.
            </p>
          ) : null}
        </div>

        <div className="min-h-0 flex-1">
          <ChatWindow
            key={chatLayoutKey}
            documentIds={selectedIds}
            sessionId={sessionId}
            initialMessages={prefetchedMessages}
            onSessionCreated={onSessionCreated}
          />
        </div>
      </div>
    </div>
  );
}

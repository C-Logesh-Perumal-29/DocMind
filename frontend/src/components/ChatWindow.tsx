import { useCallback, useState } from "react";

import { apiClient } from "../api/client";
import { getApiErrorMessage } from "../lib/apiError";
import type { ChatMessageApi, ChatSessionListItem, Citation } from "../types";
import { MessageBubble, type ChatMessageView } from "./MessageBubble";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { TooltipProvider } from "./ui/tooltip";

function mapApiToView(messages: ChatMessageApi[]): ChatMessageView[] {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    text: m.content,
    createdAt: m.created_at,
    citations: m.citations ?? undefined,
  }));
}

interface ChatWindowProps {
  documentIds: string[];
  sessionId: string | null;
  /** Initial thread when parent remounts this component (use key to reset). */
  initialMessages?: ChatMessageView[];
  onSessionCreated?: (session: ChatSessionListItem) => void;
}

interface ChatResponse {
  answer: string;
  citations: Citation[];
}

export function ChatWindow({
  documentIds,
  sessionId,
  initialMessages = [],
  onSessionCreated,
}: ChatWindowProps): JSX.Element {
  const [messages, setMessages] = useState<ChatMessageView[]>(() => initialMessages);
  const [question, setQuestion] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = useCallback(async (): Promise<void> => {
    const trimmed = question.trim();
    if (!trimmed || loading || documentIds.length === 0) return;
    setError(null);
    setLoading(true);

    const userTime = new Date().toISOString();
    let activeSessionId = sessionId;

    try {
      if (!activeSessionId) {
        const { data } = await apiClient.post<ChatSessionListItem>("/chat/sessions", {
          document_ids: documentIds,
          title: null,
        });
        activeSessionId = data.id;
        onSessionCreated?.(data);
      }

      setMessages((prev) => [
        ...prev,
        { role: "user", text: trimmed, createdAt: userTime },
        { role: "assistant", text: "", isStreaming: true, createdAt: new Date().toISOString() },
      ]);
      setQuestion("");

      const { data } = await apiClient.post<ChatResponse>("/chat", {
        document_ids: documentIds,
        question: trimmed,
        session_id: activeSessionId,
      });
      setMessages((prev) => {
        const copy = [...prev];
        const last = copy.length - 1;
        if (last >= 0 && copy[last]!.role === "assistant") {
          copy[last] = {
            ...copy[last]!,
            text: data.answer,
            citations: data.citations,
            isStreaming: false,
            createdAt: new Date().toISOString(),
          };
        }
        return copy;
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Query failed"));
      setMessages((prev) => (prev.length >= 2 ? prev.slice(0, -2) : prev));
      setQuestion(trimmed);
    } finally {
      setLoading(false);
    }
  }, [documentIds, loading, onSessionCreated, question, sessionId]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key !== "Enter" || e.shiftKey) return;
    if (e.nativeEvent.isComposing) return;
    e.preventDefault();
    void ask();
  };

  return (
    <TooltipProvider delayDuration={200}>
      {/* Use parent-provided height so the composer never gets clipped on shorter screens */}
      <Card className="flex h-full min-h-0 flex-col">
        <CardHeader className="shrink-0 pb-2">
          <CardTitle>Chat</CardTitle>
          <CardDescription>
            {documentIds.length === 0
              ? "Select documents on the left to ask questions."
              : `Grounded on ${documentIds.length} document${documentIds.length === 1 ? "" : "s"}. Responses are generated with full formatting (IST).`}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="premium-scrollbar min-h-0 flex-1 space-y-3 overflow-x-hidden overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <p className="text-sm text-muted-foreground">Type a question below to get started.</p>
            ) : null}
            {messages.map((message, idx) => (
              <MessageBubble
                key={`${message.role}-${idx}-${message.createdAt ?? idx}`}
                role={message.role}
                text={message.text}
                createdAt={message.createdAt}
                citations={message.citations}
                isStreaming={message.isStreaming}
              />
            ))}
          </div>
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-end">
            <Input
              className="flex-1"
              value={question}
              placeholder={
                documentIds.length === 0 ? "Select documents first…" : "Ask something about your documents…"
              }
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={onKeyDown}
              disabled={loading || documentIds.length === 0}
              aria-label="Question"
            />
            <Button
              type="button"
              onClick={() => void ask()}
              disabled={loading || !question.trim() || documentIds.length === 0}
            >
              {loading ? "Thinking…" : "Ask"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}

export function mapSessionApiToView(data: { messages: ChatMessageApi[] }): ChatMessageView[] {
  return mapApiToView(data.messages);
}

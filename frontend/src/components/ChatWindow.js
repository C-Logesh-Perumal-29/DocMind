import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useState } from "react";
import { apiClient } from "../api/client";
import { getApiErrorMessage } from "../lib/apiError";
import { MessageBubble } from "./MessageBubble";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { TooltipProvider } from "./ui/tooltip";
function mapApiToView(messages) {
    return messages.map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        text: m.content,
        createdAt: m.created_at,
        citations: m.citations ?? undefined,
    }));
}
export function ChatWindow({ documentIds, sessionId, initialMessages = [], onSessionCreated, }) {
    const [messages, setMessages] = useState(() => initialMessages);
    const [question, setQuestion] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const ask = useCallback(async () => {
        const trimmed = question.trim();
        if (!trimmed || loading || documentIds.length === 0)
            return;
        setError(null);
        setLoading(true);
        const userTime = new Date().toISOString();
        let activeSessionId = sessionId;
        try {
            if (!activeSessionId) {
                const { data } = await apiClient.post("/chat/sessions", {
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
            const { data } = await apiClient.post("/chat", {
                document_ids: documentIds,
                question: trimmed,
                session_id: activeSessionId,
            });
            setMessages((prev) => {
                const copy = [...prev];
                const last = copy.length - 1;
                if (last >= 0 && copy[last].role === "assistant") {
                    copy[last] = {
                        ...copy[last],
                        text: data.answer,
                        citations: data.citations,
                        isStreaming: false,
                        createdAt: new Date().toISOString(),
                    };
                }
                return copy;
            });
        }
        catch (err) {
            setError(getApiErrorMessage(err, "Query failed"));
            setMessages((prev) => (prev.length >= 2 ? prev.slice(0, -2) : prev));
            setQuestion(trimmed);
        }
        finally {
            setLoading(false);
        }
    }, [documentIds, loading, onSessionCreated, question, sessionId]);
    const onKeyDown = (e) => {
        if (e.key !== "Enter" || e.shiftKey)
            return;
        if (e.nativeEvent.isComposing)
            return;
        e.preventDefault();
        void ask();
    };
    return (_jsx(TooltipProvider, { delayDuration: 200, children: _jsxs(Card, { className: "flex h-full min-h-0 flex-col", children: [_jsxs(CardHeader, { className: "shrink-0 pb-2", children: [_jsx(CardTitle, { children: "Chat" }), _jsx(CardDescription, { children: documentIds.length === 0
                                ? "Select documents on the left to ask questions."
                                : `Grounded on ${documentIds.length} document${documentIds.length === 1 ? "" : "s"}. Responses are generated with full formatting (IST).` })] }), _jsxs(CardContent, { className: "flex min-h-0 flex-1 flex-col gap-3", children: [_jsxs("div", { className: "premium-scrollbar min-h-0 flex-1 space-y-3 overflow-x-hidden overflow-y-auto pr-1", children: [messages.length === 0 ? (_jsx("p", { className: "text-sm text-muted-foreground", children: "Type a question below to get started." })) : null, messages.map((message, idx) => (_jsx(MessageBubble, { role: message.role, text: message.text, createdAt: message.createdAt, citations: message.citations, isStreaming: message.isStreaming }, `${message.role}-${idx}-${message.createdAt ?? idx}`)))] }), error ? (_jsx("p", { className: "text-sm text-destructive", role: "alert", children: error })) : null, _jsxs("div", { className: "flex shrink-0 flex-col gap-2 sm:flex-row sm:items-end", children: [_jsx(Input, { className: "flex-1", value: question, placeholder: documentIds.length === 0 ? "Select documents first…" : "Ask something about your documents…", onChange: (e) => setQuestion(e.target.value), onKeyDown: onKeyDown, disabled: loading || documentIds.length === 0, "aria-label": "Question" }), _jsx(Button, { type: "button", onClick: () => void ask(), disabled: loading || !question.trim() || documentIds.length === 0, children: loading ? "Thinking…" : "Ask" })] })] })] }) }));
}
export function mapSessionApiToView(data) {
    return mapApiToView(data.messages);
}

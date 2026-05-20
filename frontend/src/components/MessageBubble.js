import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { BotRegular, PersonRegular } from "@fluentui/react-icons";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { formatIst12h } from "../lib/formatTime";
import { Button } from "./ui/button";
const mdComponents = {
    table: ({ children, ...props }) => (_jsx("div", { className: "my-2 w-full overflow-x-auto", children: _jsx("table", { className: "min-w-full border-collapse border border-border text-sm", ...props, children: children }) })),
    thead: ({ children, ...props }) => (_jsx("thead", { className: "bg-muted/50", ...props, children: children })),
    th: ({ children, ...props }) => (_jsx("th", { className: "border border-border px-2 py-1.5 text-left font-semibold", ...props, children: children })),
    td: ({ children, ...props }) => (_jsx("td", { className: "border border-border px-2 py-1.5 align-top", ...props, children: children })),
    tr: ({ children, ...props }) => (_jsx("tr", { className: "border-b border-border", ...props, children: children })),
    p: ({ children, ...props }) => (_jsx("p", { className: "mb-2 break-words [overflow-wrap:anywhere] last:mb-0", ...props, children: children })),
    ul: ({ children, ...props }) => (_jsx("ul", { className: "mb-2 list-inside list-disc space-y-1", ...props, children: children })),
    ol: ({ children, ...props }) => (_jsx("ol", { className: "mb-2 list-inside list-decimal space-y-1", ...props, children: children })),
};
function normalizeStreamingMarkdown(text) {
    if (!text)
        return text;
    // Preserve model output exactly except newline normalization.
    return text.replace(/\r\n/g, "\n");
}
function toMarkdownTableIfDetected(text) {
    const normalized = normalizeStreamingMarkdown(text);
    // Keep rendering non-destructive: respect model markdown as-is.
    return normalized;
}
async function copyText(value) {
    if (!value)
        return;
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(value);
            return;
        }
    }
    catch {
        /* fallback below */
    }
    try {
        const ta = document.createElement("textarea");
        ta.value = value;
        ta.setAttribute("readonly", "true");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        ta.style.pointerEvents = "none";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
    }
    catch {
        /* ignore clipboard failures */
    }
}
function AssistantBody({ text, citations: _citations, isStreaming, }) {
    // Render as one markdown block even when citations exist.
    // Splitting by citation tokens can break headings/lists/tables and cause unstructured output.
    return (_jsx("div", { className: `markdown-body text-sm leading-relaxed ${isStreaming ? "animate-in fade-in-0" : ""}`, children: _jsx(ReactMarkdown, { remarkPlugins: [remarkGfm], components: mdComponents, children: text }) }));
}
export function MessageBubble({ role, text, createdAt, citations, isStreaming }) {
    const normalizedText = toMarkdownTableIfDetected(text);
    const isAssistantStreamingEmpty = role === "assistant" && Boolean(isStreaming) && normalizedText.trim().length === 0;
    const [copied, setCopied] = useState(false);
    useEffect(() => {
        if (!copied)
            return;
        const t = window.setTimeout(() => setCopied(false), 1200);
        return () => window.clearTimeout(t);
    }, [copied]);
    const time = createdAt != null ? (_jsx("span", { className: `mt-1 block text-xs ${isAssistantStreamingEmpty ? "text-foreground/70" : "text-muted-foreground"}`, children: formatIst12h(createdAt) })) : null;
    if (role === "user") {
        return (_jsxs("div", { className: "glass-panel interactive-elevate relative flex gap-2 rounded-2xl border border-white/60 p-3 text-foreground dark:border-white/15", children: [_jsx("span", { className: "mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 text-white", "aria-label": "User", title: "User", children: _jsx(PersonRegular, { className: "h-4 w-4" }) }), _jsx(Button, { type: "button", variant: "ghost", size: "sm", className: "absolute right-1 top-1 z-20 h-7 px-2 text-xs", onClick: (e) => {
                        e.stopPropagation();
                        void copyText(text);
                        setCopied(true);
                    }, "aria-label": "Copy user message", title: copied ? "Copied" : "Copy", children: copied ? "Copied" : "⧉" }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsx("p", { className: "whitespace-pre-wrap break-words pr-8 text-sm [overflow-wrap:anywhere]", children: text }), time] })] }));
    }
    return (_jsxs("div", { className: "glass-panel interactive-elevate relative flex gap-2 rounded-2xl border border-white/60 p-3 dark:border-white/15", children: [_jsx("span", { className: "mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/80 text-slate-900 dark:bg-slate-800 dark:text-slate-100", "aria-label": "Assistant", title: "Assistant", children: _jsx(BotRegular, { className: "h-4 w-4" }) }), _jsx(Button, { type: "button", variant: "ghost", size: "sm", className: "absolute right-1 top-1 z-20 h-7 px-2 text-xs", onClick: (e) => {
                    e.stopPropagation();
                    void copyText(text);
                    setCopied(true);
                }, "aria-label": "Copy assistant message", title: copied ? "Copied" : "Copy", children: copied ? "Copied" : "⧉" }), _jsx("div", { className: `min-w-0 flex-1 max-w-full pr-8 ${isAssistantStreamingEmpty ? "min-h-5" : ""}`, children: isAssistantStreamingEmpty ? (_jsx("p", { className: "text-sm text-foreground/70", children: "Thinking..." })) : (_jsx(AssistantBody, { text: normalizedText, citations: citations, isStreaming: isStreaming })) }), time] }));
}

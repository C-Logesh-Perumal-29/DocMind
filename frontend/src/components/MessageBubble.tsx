import { useEffect, useState } from "react";
import { BotRegular, PersonRegular } from "@fluentui/react-icons";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { formatIst12h } from "../lib/formatTime";
import type { Citation } from "../types";
import { Button } from "./ui/button";

const mdComponents: Components = {
  table: ({ children, ...props }) => (
    <div className="my-2 w-full overflow-x-auto">
      <table className="min-w-full border-collapse border border-border text-sm" {...props}>
        {children}
      </table>
    </div>
  ),
  thead: ({ children, ...props }) => (
    <thead className="bg-muted/50" {...props}>
      {children}
    </thead>
  ),
  th: ({ children, ...props }) => (
    <th className="border border-border px-2 py-1.5 text-left font-semibold" {...props}>
      {children}
    </th>
  ),
  td: ({ children, ...props }) => (
    <td className="border border-border px-2 py-1.5 align-top" {...props}>
      {children}
    </td>
  ),
  tr: ({ children, ...props }) => (
    <tr className="border-b border-border" {...props}>
      {children}
    </tr>
  ),
  p: ({ children, ...props }) => (
    <p className="mb-2 break-words [overflow-wrap:anywhere] last:mb-0" {...props}>
      {children}
    </p>
  ),
  ul: ({ children, ...props }) => (
    <ul className="mb-2 list-inside list-disc space-y-1" {...props}>
      {children}
    </ul>
  ),
  ol: ({ children, ...props }) => (
    <ol className="mb-2 list-inside list-decimal space-y-1" {...props}>
      {children}
    </ol>
  ),
};

function normalizeStreamingMarkdown(text: string): string {
  if (!text) return text;
  // Preserve model output exactly except newline normalization.
  return text.replace(/\r\n/g, "\n");
}

function toMarkdownTableIfDetected(text: string): string {
  const normalized = normalizeStreamingMarkdown(text);
  // Keep rendering non-destructive: respect model markdown as-is.
  return normalized;
}

async function copyText(value: string): Promise<void> {
  if (!value) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return;
    }
  } catch {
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
  } catch {
    /* ignore clipboard failures */
  }
}

function AssistantBody({
  text,
  citations: _citations,
  isStreaming,
}: {
  text: string;
  citations?: Citation[];
  isStreaming?: boolean;
}): JSX.Element {
  // Render as one markdown block even when citations exist.
  // Splitting by citation tokens can break headings/lists/tables and cause unstructured output.
  return (
    <div className={`markdown-body text-sm leading-relaxed ${isStreaming ? "animate-in fade-in-0" : ""}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
        {text}
      </ReactMarkdown>
    </div>
  );
}

export interface ChatMessageView {
  role: "user" | "assistant";
  text: string;
  createdAt?: string;
  citations?: Citation[];
  isStreaming?: boolean;
}

interface MessageBubbleProps extends ChatMessageView {}

export function MessageBubble({ role, text, createdAt, citations, isStreaming }: MessageBubbleProps): JSX.Element {
  const normalizedText = toMarkdownTableIfDetected(text);
  const isAssistantStreamingEmpty = role === "assistant" && Boolean(isStreaming) && normalizedText.trim().length === 0;
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1200);
    return () => window.clearTimeout(t);
  }, [copied]);

  const time =
    createdAt != null ? (
      <span className={`mt-1 block text-xs ${isAssistantStreamingEmpty ? "text-foreground/70" : "text-muted-foreground"}`}>
        {formatIst12h(createdAt)}
      </span>
    ) : null;

  if (role === "user") {
    return (
      <div className="glass-panel interactive-elevate relative flex gap-2 rounded-2xl border border-white/60 p-3 text-foreground dark:border-white/15">
        <span
          className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 text-white"
          aria-label="User"
          title="User"
        >
          <PersonRegular className="h-4 w-4" />
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="absolute right-1 top-1 z-20 h-7 px-2 text-xs"
          onClick={(e) => {
            e.stopPropagation();
            void copyText(text);
            setCopied(true);
          }}
          aria-label="Copy user message"
          title={copied ? "Copied" : "Copy"}
        >
          {copied ? "Copied" : "⧉"}
        </Button>
        <div className="min-w-0 flex-1">
          <p className="whitespace-pre-wrap break-words pr-8 text-sm [overflow-wrap:anywhere]">{text}</p>
          {time}
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel interactive-elevate relative flex gap-2 rounded-2xl border border-white/60 p-3 dark:border-white/15">
      <span
        className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/80 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
        aria-label="Assistant"
        title="Assistant"
      >
        <BotRegular className="h-4 w-4" />
      </span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="absolute right-1 top-1 z-20 h-7 px-2 text-xs"
        onClick={(e) => {
          e.stopPropagation();
          void copyText(text);
          setCopied(true);
        }}
        aria-label="Copy assistant message"
        title={copied ? "Copied" : "Copy"}
      >
        {copied ? "Copied" : "⧉"}
      </Button>
      <div className={`min-w-0 flex-1 max-w-full pr-8 ${isAssistantStreamingEmpty ? "min-h-5" : ""}`}>
        {isAssistantStreamingEmpty ? (
          <p className="text-sm text-foreground/70">Thinking...</p>
        ) : (
          <AssistantBody text={normalizedText} citations={citations} isStreaming={isStreaming} />
        )}
      </div>
      {time}
    </div>
  );
}

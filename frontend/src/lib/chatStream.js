import { useAuthStore } from "../store/authStore";
import { handleUnauthorized } from "./authSession";
const baseURL = import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:8000/api/v1";
function parseSseBlock(block) {
    let event = null;
    const dataLines = [];
    for (const line of block.split(/\r?\n/)) {
        if (line.startsWith("event:")) {
            event = line.slice(6).trim();
        }
        else if (line.startsWith("data:")) {
            const value = line[5] === " " ? line.slice(6) : line.slice(5);
            dataLines.push(value);
        }
    }
    return { event, data: dataLines.join("\n") };
}
/**
 * POST /chat/stream with bearer auth; parse SSE (citations event, token data lines, done).
 */
export async function streamChatQuery(payload, callbacks) {
    const token = useAuthStore.getState().token;
    const headers = {
        "Content-Type": "application/json",
    };
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(`${baseURL}/chat/stream`, {
        method: "POST",
        headers,
        body: JSON.stringify({
            document_ids: payload.document_ids,
            question: payload.question,
            session_id: payload.session_id ?? null,
        }),
    });
    if (!res.ok) {
        if (res.status === 401) {
            handleUnauthorized("Your session expired while streaming chat.");
            callbacks.onError("Unauthorized. Please sign in again.");
            return;
        }
        let detail = `Request failed (${res.status})`;
        try {
            const body = (await res.json());
            if (typeof body.detail === "string")
                detail = body.detail;
        }
        catch {
            /* ignore */
        }
        callbacks.onError(detail);
        return;
    }
    const reader = res.body?.getReader();
    if (!reader) {
        callbacks.onError("No response body");
        return;
    }
    const decoder = new TextDecoder();
    let buffer = "";
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done)
                break;
            buffer += decoder.decode(value, { stream: true });
            const parts = buffer.split(/\r?\n\r?\n/);
            buffer = parts.pop() ?? "";
            for (const raw of parts) {
                if (!raw.trim())
                    continue;
                const { event, data } = parseSseBlock(raw);
                if (event === "citations") {
                    try {
                        const parsed = JSON.parse(data);
                        callbacks.onCitations(Array.isArray(parsed) ? parsed : []);
                    }
                    catch {
                        callbacks.onCitations([]);
                    }
                    continue;
                }
                if (event === "done") {
                    callbacks.onDone();
                    continue;
                }
                if (data.startsWith("[LLM error]")) {
                    callbacks.onError(data.replace(/^\[LLM error\]\s*/, ""));
                    await reader.cancel();
                    return;
                }
                if (data.startsWith("[DONE]")) {
                    callbacks.onDone();
                    continue;
                }
                if (data.length > 0) {
                    callbacks.onToken(data);
                }
            }
        }
        if (buffer.trim()) {
            const { event, data } = parseSseBlock(buffer);
            if (event === "citations") {
                try {
                    const parsed = JSON.parse(data);
                    callbacks.onCitations(Array.isArray(parsed) ? parsed : []);
                }
                catch {
                    callbacks.onCitations([]);
                }
            }
            else if (event === "done" || data === "[DONE]") {
                callbacks.onDone();
            }
            else if (data.length > 0 && !data.startsWith("[LLM error]")) {
                callbacks.onToken(data);
            }
        }
    }
    catch (e) {
        callbacks.onError(e instanceof Error ? e.message : "Stream read failed");
    }
}

import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DocumentList } from "../components/DocumentList";
import { useDocuments } from "../hooks/useDocuments";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Skeleton } from "../components/ui/skeleton";
function matchesFilters(doc, query, status) {
    const q = query.trim().toLowerCase();
    const nameOk = !q || doc.filename.toLowerCase().includes(q);
    const statusOk = status === "all" || doc.status === status;
    return nameOk && statusOk;
}
export function Collections() {
    const { data = [], isLoading, isError, error, refetch } = useDocuments();
    const [query, setQuery] = useState("");
    const [status, setStatus] = useState("all");
    const filtered = useMemo(() => data.filter((d) => matchesFilters(d, query, status)), [data, query, status]);
    return (_jsxs("div", { className: "mx-auto max-w-5xl space-y-8 p-4 py-8 md:p-6", children: [_jsxs("div", { children: [_jsx("h1", { className: "hero-gradient-text text-3xl font-bold tracking-tight", children: "Library" }), _jsx("p", { className: "mt-1 text-muted-foreground", children: "Search and filter your uploaded documents. Multi-select rows to chat across files." })] }), _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Filters" }), _jsx(CardDescription, { children: "Search by filename and narrow results by ingestion status." })] }), _jsxs(CardContent, { className: "grid gap-4 sm:grid-cols-2", children: [_jsxs("div", { className: "grid gap-2", children: [_jsx(Label, { htmlFor: "library-search", children: "Search by filename" }), _jsx(Input, { id: "library-search", value: query, onChange: (e) => setQuery(e.target.value), placeholder: "e.g. report.pdf", autoComplete: "off" })] }), _jsxs("div", { className: "grid gap-2", children: [_jsx("span", { className: "text-sm font-medium leading-none", children: "Status" }), _jsx("div", { className: "flex flex-wrap gap-2", children: ["all", "queued", "processing", "ready", "failed"].map((s) => (_jsx(Button, { type: "button", size: "sm", variant: status === s ? "default" : "outline", onClick: () => setStatus(s), children: s === "all" ? "All" : s }, s))) })] })] })] }), _jsxs("div", { children: [_jsxs("div", { className: "mb-3 flex items-center justify-between gap-2", children: [_jsxs("h2", { className: "text-lg font-semibold", children: ["Results (", filtered.length, ")"] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: () => refetch(), children: "Refresh" }), _jsx(Button, { type: "button", variant: "ghost", size: "sm", disabled: !query && status === "all", onClick: () => {
                                            setQuery("");
                                            setStatus("all");
                                        }, children: "Clear filters" })] })] }), isLoading ? (_jsxs("div", { className: "space-y-3", children: [_jsx(Skeleton, { className: "h-24 w-full" }), _jsx(Skeleton, { className: "h-24 w-full" })] })) : isError ? (_jsxs(Card, { className: "border-destructive/50", children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Couldn't load documents" }), _jsx(CardDescription, { children: error instanceof Error ? error.message : "Something went wrong." })] }), _jsx(CardFooter, { children: _jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: () => refetch(), children: "Try again" }) })] })) : data.length === 0 ? (_jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "No documents yet" }), _jsx(CardDescription, { children: "Upload your first file from Dashboard to start building your library." })] }), _jsx(CardFooter, { children: _jsx(Button, { asChild: true, size: "sm", children: _jsx(Link, { to: "/dashboard", children: "Go to Dashboard upload" }) }) })] })) : filtered.length === 0 ? (_jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "No documents match these filters" }), _jsx(CardDescription, { children: "Clear filters or upload new files to broaden your result set." })] }), _jsx(CardFooter, { children: _jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: () => {
                                        setQuery("");
                                        setStatus("all");
                                    }, children: "Reset filters" }) })] })) : (_jsx("div", { className: "premium-scrollbar max-h-[32rem] overflow-y-auto pr-1", children: _jsx(DocumentList, { items: filtered, sourceLoading: false }) }))] })] }));
}

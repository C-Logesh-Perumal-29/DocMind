import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Separator } from "./ui/separator";
export function CitationPanel({ citations }) {
    return (_jsxs(Card, { className: "h-full", children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { className: "text-lg", children: "Citations" }), _jsx(CardDescription, { children: "Snippets retrieved for the latest answer." })] }), _jsx(CardContent, { className: "space-y-3", children: citations.length === 0 ? (_jsx("p", { className: "text-sm text-muted-foreground", children: "No citations yet \u2014 ask a question to populate this panel." })) : (citations.map((citation, index) => (_jsxs("div", { children: [index > 0 ? _jsx(Separator, { className: "my-3" }) : null, _jsxs("div", { className: "space-y-1 rounded-md border bg-muted/30 p-3 text-sm", children: [_jsxs("p", { className: "text-xs font-medium text-muted-foreground", children: ["Page ", citation.page ?? "N/A"] }), _jsx("p", { className: "leading-relaxed", children: citation.snippet })] })] }, `${citation.chunk_id}-${index}`)))) })] }));
}

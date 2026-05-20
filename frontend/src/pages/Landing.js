import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Separator } from "../components/ui/separator";
const features = [
    {
        title: "Grounded answers",
        description: "Responses are grounded in your uploaded documents with citations you can verify.",
    },
    {
        title: "Fast ingestion",
        description: "Upload PDFs and text files; we chunk, embed, and index them for retrieval.",
    },
    {
        title: "Citation-first",
        description: "See snippets and page hints alongside each answer so you can trust the source.",
    },
    {
        title: "Private workspace",
        description: "Your documents stay scoped to your account. Sign in to manage your library.",
    },
];
export function Landing() {
    return (_jsxs("div", { className: "flex min-h-screen flex-col", children: [_jsx("header", { className: "glass-panel sticky top-3 z-40 mx-3 mt-3 rounded-2xl border border-white/60 dark:border-white/20", children: _jsxs("div", { className: "mx-auto flex h-14 max-w-6xl items-center justify-between px-4", children: [_jsx("span", { className: "hero-gradient-text text-lg font-semibold tracking-tight", children: "DocMind" }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Button, { variant: "ghost", asChild: true, children: _jsx(Link, { to: "/login", children: "Sign in" }) }), _jsx(Button, { asChild: true, children: _jsx(Link, { to: "/register", children: "Get started" }) })] })] }) }), _jsxs("main", { className: "flex-1", children: [_jsx("section", { className: "py-16 md:py-24", children: _jsx("div", { className: "mx-auto max-w-6xl px-4", children: _jsxs("div", { className: "glass-panel-strong mx-auto max-w-4xl rounded-3xl p-8 text-center md:p-12", children: [_jsx("h1", { className: "text-4xl font-bold tracking-tight md:text-6xl", children: _jsx("span", { className: "hero-gradient-text", children: "AI document intelligence" }) }), _jsx("p", { className: "mt-4 text-lg text-muted-foreground", children: "Chat with your files using grounded retrieval, citations, and a clean workspace built for teams." }), _jsxs("div", { className: "mt-8 flex flex-wrap items-center justify-center gap-3", children: [_jsx(Button, { size: "lg", asChild: true, children: _jsx(Link, { to: "/register", children: "Create an account" }) }), _jsx(Button, { size: "lg", variant: "outline", asChild: true, children: _jsx(Link, { to: "/login", children: "I already have an account" }) })] })] }) }) }), _jsx("section", { className: "py-16", children: _jsxs("div", { className: "mx-auto max-w-6xl px-4", children: [_jsx("h2", { className: "text-center text-2xl font-semibold tracking-tight", children: "Why DocMind" }), _jsx("p", { className: "mx-auto mt-2 max-w-2xl text-center text-muted-foreground", children: "Everything you need to turn documents into a searchable knowledge base." }), _jsx("div", { className: "mt-10 grid gap-6 sm:grid-cols-2", children: features.map((feature) => (_jsxs(Card, { className: "animate-in fade-in-0 duration-300", children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { className: "text-lg", children: feature.title }), _jsx(CardDescription, { children: feature.description })] }), _jsx(CardContent, { className: "pt-0", children: _jsx(Separator, {}) })] }, feature.title))) })] }) })] }), _jsx("footer", { className: "py-8", children: _jsxs("div", { className: "mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground sm:flex-row", children: [_jsx("p", { children: "DocMind \u2014 grounded answers from your documents." }), _jsxs("div", { className: "flex gap-4", children: [_jsx(Link, { to: "/login", className: "hover:text-foreground", children: "Sign in" }), _jsx(Link, { to: "/register", className: "hover:text-foreground", children: "Register" })] })] }) })] }));
}

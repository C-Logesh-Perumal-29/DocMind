import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Book24Filled, Book24Regular, Chat24Filled, Chat24Regular, Home24Filled, Home24Regular, PanelLeft24Regular, Settings24Filled, Settings24Regular, } from "@fluentui/react-icons";
import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ThemeToggle } from "../theme/ThemeToggle";
import { Button } from "../ui/button";
import { Breadcrumb } from "../ui/breadcrumb";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
import { useAuthStore } from "../../store/authStore";
const SIDEBAR_KEY = "docmind-sidebar-collapsed";
const SIDEBAR_ICON_CLASS = "h-6 w-6 shrink-0";
function navButtonClass(active, collapsed) {
    return [
        "group relative flex w-full items-center rounded-xl text-sm font-medium premium-transition",
        collapsed ? "mx-auto h-11 w-11 justify-center px-0" : "h-11 gap-2.5 px-3 py-2",
        active
            ? "bg-white/70 text-foreground shadow-soft dark:bg-white/10 dark:text-foreground"
            : "text-muted-foreground hover:bg-white/60 hover:text-foreground dark:hover:bg-white/8",
    ].join(" ");
}
export function AppLayout() {
    const setToken = useAuthStore((s) => s.setToken);
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [collapsed, setCollapsed] = useState(false);
    useEffect(() => {
        try {
            setCollapsed(localStorage.getItem(SIDEBAR_KEY) === "1");
        }
        catch {
            /* ignore */
        }
    }, []);
    useEffect(() => {
        try {
            localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0");
        }
        catch {
            /* ignore */
        }
    }, [collapsed]);
    const crumbs = useMemo(() => {
        const base = [{ label: "DocMind", href: "/dashboard" }];
        if (pathname.startsWith("/dashboard"))
            return [...base, { label: "Dashboard" }];
        if (pathname.startsWith("/collections"))
            return [...base, { label: "Library" }];
        if (pathname.startsWith("/settings"))
            return [...base, { label: "Settings" }];
        if (pathname.startsWith("/chat"))
            return [...base, { label: "Chat" }];
        return base;
    }, [pathname]);
    const signOut = () => {
        setToken(null);
        navigate("/login", { replace: true });
    };
    return (_jsx(TooltipProvider, { delayDuration: 150, children: _jsxs("div", { className: "relative flex min-h-screen", children: [_jsx("div", { className: "pointer-events-none absolute inset-0 -z-10 opacity-70 [background:var(--gradient-bg)]" }), _jsxs("aside", { className: `glass-panel-strong sticky top-0 z-30 m-3 flex h-[calc(100vh-1.5rem)] shrink-0 flex-col border border-white/60 transition-[width] duration-300 dark:border-white/20 ${collapsed ? "w-[72px]" : "w-56"}`, children: [_jsxs("div", { className: `flex h-14 items-center border-b border-white/50 px-2 dark:border-white/10 ${collapsed ? "justify-center" : "justify-between gap-2"}`, children: [!collapsed ? (_jsx(Link, { to: "/dashboard", className: "hero-gradient-text truncate px-2 text-lg font-bold tracking-tight", children: "DocMind" })) : (_jsx("span", { className: "sr-only", children: "DocMind" })), _jsx(Button, { type: "button", variant: "ghost", size: "icon", className: "shrink-0", "aria-label": collapsed ? "Expand sidebar" : "Collapse sidebar", onClick: () => setCollapsed((c) => !c), children: _jsx(PanelLeft24Regular, { className: `h-5 w-5 transition-transform ${collapsed ? "rotate-180" : ""}` }) })] }), _jsxs("nav", { className: "flex flex-1 flex-col gap-2 p-2", "aria-label": "Main", children: [_jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(NavLink, { to: "/dashboard", className: ({ isActive }) => navButtonClass(isActive, collapsed), end: true, children: ({ isActive }) => (_jsxs(_Fragment, { children: [isActive ? _jsx(Home24Filled, { className: SIDEBAR_ICON_CLASS }) : _jsx(Home24Regular, { className: SIDEBAR_ICON_CLASS }), !collapsed ? _jsx("span", { children: "Dashboard" }) : _jsx("span", { className: "sr-only", children: "Dashboard" })] })) }) }), collapsed ? _jsx(TooltipContent, { side: "right", children: "Dashboard" }) : null] }), _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(NavLink, { to: "/collections", className: ({ isActive }) => navButtonClass(isActive, collapsed), children: ({ isActive }) => (_jsxs(_Fragment, { children: [isActive ? _jsx(Book24Filled, { className: SIDEBAR_ICON_CLASS }) : _jsx(Book24Regular, { className: SIDEBAR_ICON_CLASS }), !collapsed ? _jsx("span", { children: "Library" }) : _jsx("span", { className: "sr-only", children: "Library" })] })) }) }), collapsed ? _jsx(TooltipContent, { side: "right", children: "Library" }) : null] }), _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(NavLink, { to: "/chat", className: ({ isActive }) => navButtonClass(isActive || pathname.startsWith("/chat"), collapsed), children: ({ isActive }) => (_jsxs(_Fragment, { children: [isActive || pathname.startsWith("/chat") ? (_jsx(Chat24Filled, { className: SIDEBAR_ICON_CLASS })) : (_jsx(Chat24Regular, { className: SIDEBAR_ICON_CLASS })), !collapsed ? _jsx("span", { children: "Chat" }) : _jsx("span", { className: "sr-only", children: "Chat" })] })) }) }), collapsed ? _jsx(TooltipContent, { side: "right", children: "Chat" }) : null] }), _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(NavLink, { to: "/settings", className: ({ isActive }) => navButtonClass(isActive, collapsed), children: ({ isActive }) => (_jsxs(_Fragment, { children: [isActive ? _jsx(Settings24Filled, { className: SIDEBAR_ICON_CLASS }) : _jsx(Settings24Regular, { className: SIDEBAR_ICON_CLASS }), !collapsed ? _jsx("span", { children: "Settings" }) : _jsx("span", { className: "sr-only", children: "Settings" })] })) }) }), collapsed ? _jsx(TooltipContent, { side: "right", children: "Settings" }) : null] })] })] }), _jsxs("div", { className: "flex min-w-0 flex-1 flex-col pr-3", children: [_jsx("header", { className: "glass-panel sticky top-3 z-40 mx-auto mt-3 w-full max-w-6xl rounded-2xl border border-white/60 dark:border-white/20", children: _jsxs("div", { className: "mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4", children: [_jsx(Breadcrumb, { items: crumbs, className: "min-w-0" }), _jsxs("div", { className: "flex shrink-0 items-center gap-2", children: [_jsx(ThemeToggle, {}), _jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: signOut, children: "Sign out" })] })] }) }), _jsx("main", { className: "flex-1 pt-3", children: _jsx(Outlet, {}) })] })] }) }));
}

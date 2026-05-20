import {
  Book24Filled,
  Book24Regular,
  Chat24Filled,
  Chat24Regular,
  Home24Filled,
  Home24Regular,
  PanelLeft24Regular,
  Settings24Filled,
  Settings24Regular,
} from "@fluentui/react-icons";
import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import { ThemeToggle } from "../theme/ThemeToggle";
import { Button } from "../ui/button";
import { Breadcrumb, type Crumb } from "../ui/breadcrumb";
import { useAuthStore } from "../../store/authStore";

const SIDEBAR_KEY = "docmind-sidebar-collapsed";

function navButtonClass(active: boolean, collapsed: boolean): string {
  return [
    "group relative flex w-full items-center rounded-xl text-sm font-medium premium-transition",
    collapsed ? "h-10 justify-center px-0" : "gap-3 px-3 py-2",
    active
      ? "bg-white/70 text-foreground shadow-soft dark:bg-white/10 dark:text-foreground"
      : "text-muted-foreground hover:bg-white/60 hover:text-foreground dark:hover:bg-white/8",
  ].join(" ");
}

export function AppLayout(): JSX.Element {
  const setToken = useAuthStore((s) => s.setToken);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(SIDEBAR_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  const crumbs: Crumb[] = useMemo(() => {
    const base: Crumb[] = [{ label: "DocMind", href: "/dashboard" }];
    if (pathname.startsWith("/dashboard")) return [...base, { label: "Dashboard" }];
    if (pathname.startsWith("/collections")) return [...base, { label: "Library" }];
    if (pathname.startsWith("/settings")) return [...base, { label: "Settings" }];
    if (pathname.startsWith("/chat")) return [...base, { label: "Chat" }];
    return base;
  }, [pathname]);

  const signOut = (): void => {
    setToken(null);
    navigate("/login", { replace: true });
  };

  return (
    <div className="relative flex min-h-screen">
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-70 [background:var(--gradient-bg)]" />
      <aside
        className={`glass-panel-strong sticky top-0 z-30 m-3 flex h-[calc(100vh-1.5rem)] shrink-0 flex-col border border-white/60 transition-[width] duration-300 dark:border-white/20 ${
          collapsed ? "w-[72px]" : "w-56"
        }`}
      >
        <div
          className={`flex h-14 items-center border-b border-white/50 px-2 dark:border-white/10 ${
            collapsed ? "justify-center" : "justify-between gap-2"
          }`}
        >
          {!collapsed ? (
            <Link to="/dashboard" className="hero-gradient-text truncate px-2 text-lg font-bold tracking-tight">
              DocMind
            </Link>
          ) : (
            <span className="sr-only">DocMind</span>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed((c) => !c)}
          >
            <PanelLeft24Regular className={`h-5 w-5 transition-transform ${collapsed ? "rotate-180" : ""}`} />
          </Button>
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-2" aria-label="Main">
          <NavLink to="/dashboard" className={({ isActive }) => navButtonClass(isActive, collapsed)} end>
            {({ isActive }) => (
              <>
                {isActive ? <Home24Filled className="h-5 w-5 shrink-0" /> : <Home24Regular className="h-5 w-5 shrink-0" />}
                {!collapsed ? <span>Dashboard</span> : <span className="sr-only">Dashboard</span>}
              </>
            )}
          </NavLink>
          <NavLink to="/collections" className={({ isActive }) => navButtonClass(isActive, collapsed)}>
            {({ isActive }) => (
              <>
                {isActive ? <Book24Filled className="h-5 w-5 shrink-0" /> : <Book24Regular className="h-5 w-5 shrink-0" />}
                {!collapsed ? <span>Library</span> : <span className="sr-only">Library</span>}
              </>
            )}
          </NavLink>
          <NavLink
            to="/chat"
            className={({ isActive }) => navButtonClass(isActive || pathname.startsWith("/chat"), collapsed)}
          >
            {({ isActive }) => (
              <>
                {isActive || pathname.startsWith("/chat") ? (
                  <Chat24Filled className="h-5 w-5 shrink-0" />
                ) : (
                  <Chat24Regular className="h-5 w-5 shrink-0" />
                )}
                {!collapsed ? <span>Chat</span> : <span className="sr-only">Chat</span>}
              </>
            )}
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => navButtonClass(isActive, collapsed)}>
            {({ isActive }) => (
              <>
                {isActive ? <Settings24Filled className="h-5 w-5 shrink-0" /> : <Settings24Regular className="h-5 w-5 shrink-0" />}
                {!collapsed ? <span>Settings</span> : <span className="sr-only">Settings</span>}
              </>
            )}
          </NavLink>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pr-3">
        <header className="glass-panel sticky top-3 z-40 mx-auto mt-3 w-full max-w-6xl rounded-2xl border border-white/60 dark:border-white/20">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
            <Breadcrumb items={crumbs} className="min-w-0" />
            <div className="flex shrink-0 items-center gap-2">
              <ThemeToggle />
              <Button type="button" variant="outline" size="sm" onClick={signOut}>
                Sign out
              </Button>
            </div>
          </div>
        </header>
        <main className="flex-1 pt-3">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

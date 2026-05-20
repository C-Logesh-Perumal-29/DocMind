import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis, } from "recharts";
import { useDocuments } from "../hooks/useDocuments";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
export function UsageChart() {
    const { data = [] } = useDocuments();
    const uploadsByDay = useMemo(() => {
        const localYmd = (d) => {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, "0");
            const day = String(d.getDate()).padStart(2, "0");
            return `${y}-${m}-${day}`;
        };
        const days = [];
        const now = new Date();
        for (let i = 6; i >= 0; i -= 1) {
            const d = new Date(now);
            d.setDate(d.getDate() - i);
            d.setHours(0, 0, 0, 0);
            days.push({
                label: d.toLocaleDateString(undefined, { weekday: "short" }),
                key: localYmd(d),
            });
        }
        const counts = new Map();
        days.forEach((x) => counts.set(x.key, 0));
        data.forEach((doc) => {
            if (!doc.created_at)
                return;
            const created = new Date(doc.created_at);
            const key = localYmd(created);
            if (counts.has(key)) {
                counts.set(key, (counts.get(key) ?? 0) + 1);
            }
        });
        return days.map((d) => ({ day: d.label, key: d.key, uploads: counts.get(d.key) ?? 0 }));
    }, [data]);
    const analytics = useMemo(() => {
        const statusCounter = { queued: 0, processing: 0, ready: 0, failed: 0 };
        data.forEach((doc) => {
            statusCounter[doc.status] += 1;
        });
        const statusCounts = [
            { name: "Queued", count: statusCounter.queued, color: "#94A3B8" },
            { name: "Processing", count: statusCounter.processing, color: "#38BDF8" },
            { name: "Ready", count: statusCounter.ready, color: "#22C55E" },
            { name: "Failed", count: statusCounter.failed, color: "#EF4444" },
        ];
        const dayOfWeekNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        const dayOfWeekCounts = dayOfWeekNames.map((day) => ({ day, uploads: 0 }));
        data.forEach((doc) => {
            if (!doc.created_at)
                return;
            const idx = new Date(doc.created_at).getDay();
            dayOfWeekCounts[idx].uploads += 1;
        });
        let running = 0;
        const cumulativeUploads = uploadsByDay.map((d) => {
            running += d.uploads;
            return { day: d.day, cumulative: running };
        });
        const uploadsLast7Days = uploadsByDay.reduce((acc, d) => acc + d.uploads, 0);
        const total = data.length;
        const readyRate = total > 0 ? Math.round((statusCounter.ready / total) * 100) : 0;
        return {
            statusCounts,
            dayOfWeekCounts,
            cumulativeUploads,
            uploadsTrend: uploadsByDay.map((d) => ({ day: d.day, uploads: d.uploads })),
            kpis: [
                { label: "Total documents", value: String(total), hint: "Library size" },
                { label: "Ready rate", value: `${readyRate}%`, hint: `${statusCounter.ready} ready` },
                { label: "Failed docs", value: String(statusCounter.failed), hint: "Needs re-upload/check" },
                { label: "Uploads (7d)", value: String(uploadsLast7Days), hint: "Recent ingestion volume" },
            ],
        };
    }, [data, uploadsByDay]);
    return (_jsxs("div", { className: "space-y-6", children: [_jsx("div", { className: "grid gap-4 sm:grid-cols-2 xl:grid-cols-4", children: analytics.kpis.map((kpi) => (_jsxs(Card, { children: [_jsxs(CardHeader, { className: "pb-2", children: [_jsx(CardDescription, { children: kpi.label }), _jsx(CardTitle, { className: "text-2xl", children: kpi.value })] }), _jsx(CardContent, { children: _jsx("p", { className: "text-xs text-muted-foreground", children: kpi.hint }) })] }, kpi.label))) }), _jsxs("div", { className: "grid gap-6 lg:grid-cols-2", children: [_jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Documents by status" }), _jsx(CardDescription, { children: "Operational health of your library." })] }), _jsx(CardContent, { children: _jsx("div", { className: "h-[260px] w-full", children: _jsx(ResponsiveContainer, { width: "100%", height: "100%", children: _jsxs(BarChart, { data: analytics.statusCounts, children: [_jsx(CartesianGrid, { strokeDasharray: "3 3" }), _jsx(XAxis, { dataKey: "name", tick: { fontSize: 11 } }), _jsx(YAxis, { allowDecimals: false }), _jsx(ChartTooltip, { cursor: { fill: "hsl(var(--muted) / 0.2)" } }), _jsx(Bar, { dataKey: "count", name: "Documents", radius: [6, 6, 0, 0], children: analytics.statusCounts.map((entry) => (_jsx(Cell, { fill: entry.color }, entry.name))) })] }) }) }) })] }), _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Upload trend (last 7 days)" }), _jsx(CardDescription, { children: "Recent ingestion pattern by day." })] }), _jsx(CardContent, { children: _jsx("div", { className: "h-[260px] w-full", children: _jsx(ResponsiveContainer, { width: "100%", height: "100%", children: _jsxs(AreaChart, { data: analytics.uploadsTrend, children: [_jsx(CartesianGrid, { strokeDasharray: "3 3" }), _jsx(XAxis, { dataKey: "day" }), _jsx(YAxis, { allowDecimals: false }), _jsx(ChartTooltip, {}), _jsx(Area, { type: "monotone", dataKey: "uploads", name: "Uploads", stroke: "hsl(var(--primary))", fill: "hsl(var(--primary) / 0.25)", strokeWidth: 2 })] }) }) }) })] }), _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Uploads by day of week" }), _jsx(CardDescription, { children: "Distribution view across weekdays." })] }), _jsx(CardContent, { children: _jsx("div", { className: "h-[260px] w-full", children: _jsx(ResponsiveContainer, { width: "100%", height: "100%", children: _jsxs(BarChart, { data: analytics.dayOfWeekCounts, children: [_jsx(CartesianGrid, { strokeDasharray: "3 3" }), _jsx(XAxis, { dataKey: "day" }), _jsx(YAxis, { allowDecimals: false }), _jsx(ChartTooltip, {}), _jsx(Bar, { dataKey: "uploads", name: "Uploads", fill: "hsl(var(--muted-foreground) / 0.45)", radius: [6, 6, 0, 0] })] }) }) }) })] }), _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Cumulative uploads (7 days)" }), _jsx(CardDescription, { children: "Momentum curve for weekly growth." })] }), _jsx(CardContent, { children: _jsx("div", { className: "h-[260px] w-full", children: _jsx(ResponsiveContainer, { width: "100%", height: "100%", children: _jsxs(LineChart, { data: analytics.cumulativeUploads, children: [_jsx(CartesianGrid, { strokeDasharray: "3 3" }), _jsx(XAxis, { dataKey: "day" }), _jsx(YAxis, { allowDecimals: false }), _jsx(ChartTooltip, {}), _jsx(Line, { type: "monotone", dataKey: "cumulative", name: "Cumulative", stroke: "hsl(var(--chart-2, 220 70% 50%))", strokeWidth: 2, dot: { r: 3 }, activeDot: { r: 5 } })] }) }) }) })] })] })] }));
}

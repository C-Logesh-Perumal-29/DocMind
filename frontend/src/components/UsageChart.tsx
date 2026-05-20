import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useDocuments } from "../hooks/useDocuments";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";

export function UsageChart(): JSX.Element {
  const { data = [] } = useDocuments();

  const uploadsByDay = useMemo((): Array<{ day: string; key: string; uploads: number }> => {
    const localYmd = (d: Date): string => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    };
    const days: { label: string; key: string }[] = [];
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
    const counts = new Map<string, number>();
    days.forEach((x) => counts.set(x.key, 0));
    data.forEach((doc) => {
      if (!doc.created_at) return;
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
      if (!doc.created_at) return;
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

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {analytics.kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardHeader className="pb-2">
              <CardDescription>{kpi.label}</CardDescription>
              <CardTitle className="text-2xl">{kpi.value}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">{kpi.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Documents by status</CardTitle>
            <CardDescription>Operational health of your library.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.statusCounts}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <ChartTooltip cursor={{ fill: "hsl(var(--muted) / 0.2)" }} />
                  <Bar dataKey="count" name="Documents" radius={[6, 6, 0, 0]}>
                    {analytics.statusCounts.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upload trend (last 7 days)</CardTitle>
            <CardDescription>Recent ingestion pattern by day.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.uploadsTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis allowDecimals={false} />
                  <ChartTooltip />
                  <Area
                    type="monotone"
                    dataKey="uploads"
                    name="Uploads"
                    stroke="hsl(var(--primary))"
                    fill="hsl(var(--primary) / 0.25)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Uploads by day of week</CardTitle>
            <CardDescription>Distribution view across weekdays.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.dayOfWeekCounts}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis allowDecimals={false} />
                  <ChartTooltip />
                  <Bar dataKey="uploads" name="Uploads" fill="hsl(var(--muted-foreground) / 0.45)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cumulative uploads (7 days)</CardTitle>
            <CardDescription>Momentum curve for weekly growth.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.cumulativeUploads}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis allowDecimals={false} />
                  <ChartTooltip />
                  <Line
                    type="monotone"
                    dataKey="cumulative"
                    name="Cumulative"
                    stroke="hsl(var(--chart-2, 220 70% 50%))"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

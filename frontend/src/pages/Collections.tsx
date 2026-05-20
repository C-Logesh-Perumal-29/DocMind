import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { DocumentList } from "../components/DocumentList";
import { useDocuments } from "../hooks/useDocuments";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Skeleton } from "../components/ui/skeleton";
import type { DocumentItem } from "../types";

type StatusFilter = "all" | DocumentItem["status"];

function matchesFilters(doc: DocumentItem, query: string, status: StatusFilter): boolean {
  const q = query.trim().toLowerCase();
  const nameOk = !q || doc.filename.toLowerCase().includes(q);
  const statusOk = status === "all" || doc.status === status;
  return nameOk && statusOk;
}

export function Collections(): JSX.Element {
  const { data = [], isLoading, isError, error, refetch } = useDocuments();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  const filtered = useMemo(() => data.filter((d) => matchesFilters(d, query, status)), [data, query, status]);

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-4 py-8 md:p-6">
      <div>
        <h1 className="hero-gradient-text text-3xl font-bold tracking-tight">Library</h1>
        <p className="mt-1 text-muted-foreground">Search and filter your uploaded documents. Multi-select rows to chat across files.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>Search by filename and narrow results by ingestion status.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="library-search">Search by filename</Label>
            <Input
              id="library-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. report.pdf"
              autoComplete="off"
            />
          </div>
          <div className="grid gap-2">
            <span className="text-sm font-medium leading-none">Status</span>
            <div className="flex flex-wrap gap-2">
              {(["all", "queued", "processing", "ready", "failed"] as const).map((s) => (
                <Button
                  key={s}
                  type="button"
                  size="sm"
                  variant={status === s ? "default" : "outline"}
                  onClick={() => setStatus(s)}
                >
                  {s === "all" ? "All" : s}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Results ({filtered.length})</h2>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
              Refresh
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!query && status === "all"}
              onClick={() => {
                setQuery("");
                setStatus("all");
              }}
            >
              Clear filters
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : isError ? (
          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle>Couldn&apos;t load documents</CardTitle>
              <CardDescription>{error instanceof Error ? error.message : "Something went wrong."}</CardDescription>
            </CardHeader>
            <CardFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
                Try again
              </Button>
            </CardFooter>
          </Card>
        ) : data.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No documents yet</CardTitle>
              <CardDescription>Upload your first file from Dashboard to start building your library.</CardDescription>
            </CardHeader>
            <CardFooter>
              <Button asChild size="sm">
                <Link to="/dashboard">Go to Dashboard upload</Link>
              </Button>
            </CardFooter>
          </Card>
        ) : filtered.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No documents match these filters</CardTitle>
              <CardDescription>Clear filters or upload new files to broaden your result set.</CardDescription>
            </CardHeader>
            <CardFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery("");
                  setStatus("all");
                }}
              >
                Reset filters
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <div className="premium-scrollbar max-h-[32rem] overflow-y-auto pr-1">
            <DocumentList items={filtered} sourceLoading={false} />
          </div>
        )}
      </div>
    </div>
  );
}

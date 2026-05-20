import type { Citation } from "../types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Separator } from "./ui/separator";

interface CitationPanelProps {
  citations: Citation[];
}

export function CitationPanel({ citations }: CitationPanelProps): JSX.Element {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg">Citations</CardTitle>
        <CardDescription>Snippets retrieved for the latest answer.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {citations.length === 0 ? (
          <p className="text-sm text-muted-foreground">No citations yet — ask a question to populate this panel.</p>
        ) : (
          citations.map((citation, index) => (
            <div key={`${citation.chunk_id}-${index}`}>
              {index > 0 ? <Separator className="my-3" /> : null}
              <div className="space-y-1 rounded-md border bg-muted/30 p-3 text-sm">
                <p className="text-xs font-medium text-muted-foreground">Page {citation.page ?? "N/A"}</p>
                <p className="leading-relaxed">{citation.snippet}</p>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

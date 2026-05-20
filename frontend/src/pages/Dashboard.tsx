import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { apiClient } from "../api/client";
import { DocumentUpload } from "../components/DocumentUpload";
import { RecentDocumentsPreview } from "../components/RecentDocumentsPreview";
import { UsageChart } from "../components/UsageChart";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Separator } from "../components/ui/separator";
import type { UserProfile } from "../types";

export function Dashboard(): JSX.Element {
  const [uploadOpen, setUploadOpen] = useState(false);
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: async (): Promise<UserProfile> => {
      const response = await apiClient.get<UserProfile>("/auth/me");
      return response.data;
    },
    staleTime: 60_000,
  });
  const welcomeText =
    profileLoading || !profile?.full_name?.trim() ? "Welcome" : `Welcome, ${profile.full_name.trim()}`;

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-4 py-8 md:p-6">
      <div>
        <h1 className="hero-gradient-text text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-base font-medium text-foreground/90">{welcomeText}</p>
        <p className="mt-1 text-muted-foreground">Upload documents, track ingestion, and open chat when ready.</p>
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 space-y-0">
          <div>
            <CardTitle>Upload</CardTitle>
            <CardDescription>Add files — we&apos;ll parse, chunk, and index them for Q&amp;A.</CardDescription>
          </div>
          <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
            <DialogTrigger asChild>
              <Button type="button">Upload document</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Upload document</DialogTitle>
                <DialogDescription>Drag and drop or pick a file. Ingestion runs in the background.</DialogDescription>
              </DialogHeader>
              <DocumentUpload onUploaded={() => setUploadOpen(false)} />
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Use the upload button to open the dialog. Supported types include PDF, DOCX, CSV, plain text, and images (OCR).
          </p>
        </CardContent>
      </Card>

      <UsageChart />

      <Separator />

      <RecentDocumentsPreview />
    </div>
  );
}

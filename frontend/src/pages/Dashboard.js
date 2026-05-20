import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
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
export function Dashboard() {
    const [uploadOpen, setUploadOpen] = useState(false);
    const { data: profile, isLoading: profileLoading } = useQuery({
        queryKey: ["auth", "me"],
        queryFn: async () => {
            const response = await apiClient.get("/auth/me");
            return response.data;
        },
        staleTime: 60_000,
    });
    const welcomeText = profileLoading || !profile?.full_name?.trim() ? "Welcome" : `Welcome, ${profile.full_name.trim()}`;
    return (_jsxs("div", { className: "mx-auto max-w-5xl space-y-8 p-4 py-8 md:p-6", children: [_jsxs("div", { children: [_jsx("h1", { className: "hero-gradient-text text-3xl font-bold tracking-tight", children: "Dashboard" }), _jsx("p", { className: "mt-1 text-base font-medium text-foreground/90", children: welcomeText }), _jsx("p", { className: "mt-1 text-muted-foreground", children: "Upload documents, track ingestion, and open chat when ready." })] }), _jsxs(Card, { children: [_jsxs(CardHeader, { className: "flex flex-row flex-wrap items-center justify-between gap-4 space-y-0", children: [_jsxs("div", { children: [_jsx(CardTitle, { children: "Upload" }), _jsx(CardDescription, { children: "Add files \u2014 we'll parse, chunk, and index them for Q&A." })] }), _jsxs(Dialog, { open: uploadOpen, onOpenChange: setUploadOpen, children: [_jsx(DialogTrigger, { asChild: true, children: _jsx(Button, { type: "button", children: "Upload document" }) }), _jsxs(DialogContent, { className: "sm:max-w-lg", children: [_jsxs(DialogHeader, { children: [_jsx(DialogTitle, { children: "Upload document" }), _jsx(DialogDescription, { children: "Drag and drop or pick a file. Ingestion runs in the background." })] }), _jsx(DocumentUpload, { onUploaded: () => setUploadOpen(false) })] })] })] }), _jsx(CardContent, { children: _jsx("p", { className: "text-sm text-muted-foreground", children: "Use the upload button to open the dialog. Supported types include PDF, DOCX, CSV, plain text, and images (OCR)." }) })] }), _jsx(UsageChart, {}), _jsx(Separator, {}), _jsx(RecentDocumentsPreview, {})] }));
}

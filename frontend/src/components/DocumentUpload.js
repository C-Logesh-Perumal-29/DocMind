import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { apiClient } from "../api/client";
import { getApiErrorMessage } from "../lib/apiError";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { Progress } from "./ui/progress";
export function DocumentUpload({ onUploaded }) {
    const queryClient = useQueryClient();
    const [error, setError] = useState(null);
    const [uploadProgress, setUploadProgress] = useState(0);
    const uploadMutation = useMutation({
        mutationFn: async (file) => {
            const formData = new FormData();
            formData.append("file", file);
            setUploadProgress(0);
            await apiClient.post("/documents/upload", formData, {
                onUploadProgress: (ev) => {
                    const total = ev.total ?? 0;
                    if (total > 0) {
                        setUploadProgress(Math.round((ev.loaded / total) * 100));
                    }
                },
            });
        },
        onSuccess: async () => {
            setError(null);
            setUploadProgress(0);
            await queryClient.invalidateQueries({ queryKey: ["documents"] });
            onUploaded?.();
        },
        onError: (err) => {
            setUploadProgress(0);
            setError(getApiErrorMessage(err, "Upload failed"));
        },
    });
    const onDrop = useCallback(async (files) => {
        const file = files[0];
        if (!file)
            return;
        setError(null);
        await uploadMutation.mutateAsync(file);
    }, [uploadMutation]);
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        disabled: uploadMutation.isPending,
        multiple: false,
    });
    return (_jsxs("div", { className: "space-y-3", children: [_jsx(Card, { className: `border-dashed premium-transition ${isDragActive ? "border-primary bg-primary/5 shadow-glow" : ""} ${uploadMutation.isPending ? "pointer-events-none opacity-70" : ""}`, children: _jsxs(CardContent, { className: "space-y-3 p-6", children: [_jsxs("div", { ...getRootProps(), className: "cursor-pointer text-center", children: [_jsx("input", { ...getInputProps() }), _jsx("p", { className: "font-medium", children: uploadMutation.isPending ? "Uploading…" : isDragActive ? "Drop file here" : "Drop a document or click to browse" }), _jsx("p", { className: "mt-2 text-sm text-muted-foreground", children: "PDF, DOCX, CSV, text, WebP, and images (OCR). You can preview any uploaded file before taking actions." })] }), uploadMutation.isPending ? (_jsxs("div", { className: "space-y-1", children: [_jsx(Progress, { value: uploadProgress, className: "h-2" }), _jsxs("p", { className: "text-center text-xs text-muted-foreground", children: [uploadProgress, "%"] })] })) : null] }) }), error ? (_jsx("p", { className: "text-sm text-destructive", role: "alert", children: error })) : null, _jsx("div", { className: "flex justify-end", children: _jsx(Button, { type: "button", variant: "secondary", size: "sm", disabled: uploadMutation.isPending, onClick: () => queryClient.invalidateQueries({ queryKey: ["documents"] }), children: "Refresh list" }) })] }));
}

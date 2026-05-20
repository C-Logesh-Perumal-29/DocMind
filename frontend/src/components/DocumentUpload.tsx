import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";

import { apiClient } from "../api/client";
import { getApiErrorMessage } from "../lib/apiError";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { Progress } from "./ui/progress";

interface DocumentUploadProps {
  /** Called after a successful upload (e.g. close dialog). */
  onUploaded?: () => void;
}

export function DocumentUpload({ onUploaded }: DocumentUploadProps): JSX.Element {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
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
    onError: (err: unknown) => {
      setUploadProgress(0);
      setError(getApiErrorMessage(err, "Upload failed"));
    },
  });

  const onDrop = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      setError(null);
      await uploadMutation.mutateAsync(file);
    },
    [uploadMutation],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    disabled: uploadMutation.isPending,
    multiple: false,
  });

  return (
    <div className="space-y-3">
      <Card
        className={`border-dashed premium-transition ${isDragActive ? "border-primary bg-primary/5 shadow-glow" : ""} ${
          uploadMutation.isPending ? "pointer-events-none opacity-70" : ""
        }`}
      >
        <CardContent className="space-y-3 p-6">
          <div {...getRootProps()} className="cursor-pointer text-center">
            <input {...getInputProps()} />
            <p className="font-medium">
              {uploadMutation.isPending ? "Uploading…" : isDragActive ? "Drop file here" : "Drop a document or click to browse"}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              PDF, DOCX, CSV, text, WebP, and images (OCR). You can preview any uploaded file before taking actions.
            </p>
          </div>
          {uploadMutation.isPending ? (
            <div className="space-y-1">
              <Progress value={uploadProgress} className="h-2" />
              <p className="text-center text-xs text-muted-foreground">{uploadProgress}%</p>
            </div>
          ) : null}
        </CardContent>
      </Card>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex justify-end">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={uploadMutation.isPending}
          onClick={() => queryClient.invalidateQueries({ queryKey: ["documents"] })}
        >
          Refresh list
        </Button>
      </div>
    </div>
  );
}

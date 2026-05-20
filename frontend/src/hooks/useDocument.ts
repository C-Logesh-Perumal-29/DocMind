import { useQuery } from "@tanstack/react-query";

import { apiClient } from "../api/client";
import type { DocumentItem } from "../types";

export function useDocument(documentId: string | undefined) {
  return useQuery({
    queryKey: ["document", documentId],
    queryFn: async (): Promise<DocumentItem> => {
      const response = await apiClient.get<DocumentItem>(`/documents/${documentId}`);
      return response.data;
    },
    enabled: Boolean(documentId?.length),
  });
}

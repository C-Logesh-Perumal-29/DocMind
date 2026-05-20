import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../api/client";
import type { DocumentItem } from "../types";

export function useDocuments() {
  return useQuery({
    queryKey: ["documents"],
    queryFn: async (): Promise<DocumentItem[]> => {
      const response = await apiClient.get<DocumentItem[]>("/documents");
      return response.data;
    }
  });
}

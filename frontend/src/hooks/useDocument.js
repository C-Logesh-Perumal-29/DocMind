import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../api/client";
export function useDocument(documentId) {
    return useQuery({
        queryKey: ["document", documentId],
        queryFn: async () => {
            const response = await apiClient.get(`/documents/${documentId}`);
            return response.data;
        },
        enabled: Boolean(documentId?.length),
    });
}

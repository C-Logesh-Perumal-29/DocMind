import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../api/client";
export function useDeleteDocument() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (documentId) => {
            await apiClient.delete(`/documents/${documentId}`);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["documents"] });
        },
    });
}

import { useAuthStore } from "../store/authStore";
export function useAuth() {
    const token = useAuthStore((s) => s.token);
    const setToken = useAuthStore((s) => s.setToken);
    return { token, setToken, isAuthenticated: Boolean(token) };
}

import axios from "axios";
import { useAuthStore } from "../store/authStore";
import { handleUnauthorized } from "../lib/authSession";

/** Backend API base; must include /api/v1. Defaults if .env is missing (common dev mistake). */
const baseURL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
  "http://localhost:8000/api/v1";

export const apiClient = axios.create({ baseURL });

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      handleUnauthorized("Unauthorized request detected.");
    }
    return Promise.reject(error);
  },
);

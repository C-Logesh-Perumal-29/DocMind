import axios from "axios";

/**
 * Extract a user-facing message from an API or network error.
 */
export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err) && err.response?.data) {
    const data = err.response.data as { detail?: string | Array<{ msg: string }> };
    if (typeof data.detail === "string") {
      return data.detail;
    }
    if (Array.isArray(data.detail)) {
      return data.detail.map((d) => d.msg).join("; ");
    }
  }
  if (err instanceof Error) {
    return err.message;
  }
  return fallback;
}

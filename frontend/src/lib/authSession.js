import { useAuthStore } from "../store/authStore";
let unauthorizedHandled = false;
const unauthorizedMessageKey = "docmind.auth.unauthorized_message";
function currentPath() {
    try {
        const { pathname, search, hash } = window.location;
        return `${pathname}${search}${hash}`;
    }
    catch {
        return "/";
    }
}
export function handleUnauthorized(reason = "Your session expired. Please sign in again.") {
    const { setToken, token } = useAuthStore.getState();
    if (token) {
        setToken(null);
    }
    if (unauthorizedHandled)
        return;
    unauthorizedHandled = true;
    const target = `/login?next=${encodeURIComponent(currentPath())}`;
    try {
        sessionStorage.setItem(unauthorizedMessageKey, reason);
    }
    catch {
        // Ignore storage errors and continue deterministic redirect.
    }
    window.location.assign(target);
}
export function resetUnauthorizedGuardForTesting() {
    unauthorizedHandled = false;
}
export function consumeUnauthorizedMessage() {
    try {
        const message = sessionStorage.getItem(unauthorizedMessageKey);
        if (message) {
            sessionStorage.removeItem(unauthorizedMessageKey);
            return message;
        }
    }
    catch {
        // Ignore storage errors.
    }
    return null;
}

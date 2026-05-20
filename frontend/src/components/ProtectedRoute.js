import { jsx as _jsx } from "react/jsx-runtime";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
/** Renders child routes only when a JWT is present; otherwise redirects to login. */
export function ProtectedRoute() {
    const token = useAuthStore((s) => s.token);
    const location = useLocation();
    if (!token) {
        return _jsx(Navigate, { to: "/login", replace: true, state: { from: location.pathname } });
    }
    return _jsx(Outlet, {});
}

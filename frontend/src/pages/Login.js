import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import axios from "axios";
import { Eye24Regular, EyeOff24Regular } from "@fluentui/react-icons";
import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { apiClient } from "../api/client";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { consumeUnauthorizedMessage } from "../lib/authSession";
import { getApiErrorMessage } from "../lib/apiError";
import { useAuthStore } from "../store/authStore";
export function Login() {
    const [notice] = useState(() => consumeUnauthorizedMessage());
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const setToken = useAuthStore((s) => s.setToken);
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const nextFromQuery = searchParams.get("next");
    const from = nextFromQuery || location.state?.from || "/dashboard";
    const submit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            const response = await apiClient.post("/auth/login", { email, password });
            setToken(response.data.access_token);
            navigate(from, { replace: true });
        }
        catch (err) {
            if (axios.isAxiosError(err) && err.response?.status === 401) {
                setError("Invalid email or password.");
            }
            else {
                setError(getApiErrorMessage(err, "Login failed"));
            }
        }
        finally {
            setLoading(false);
        }
    };
    return (_jsx("div", { className: "relative z-0 flex min-h-screen flex-col items-center justify-center p-4", children: _jsxs(Card, { className: "relative z-10 w-full max-w-md", children: [_jsxs(CardHeader, { className: "space-y-1", children: [_jsx(CardTitle, { className: "hero-gradient-text text-2xl", children: "Sign in" }), _jsx(CardDescription, { children: "Use your account credentials to access DocMind." })] }), _jsxs("form", { onSubmit: submit, noValidate: true, children: [_jsxs(CardContent, { className: "grid gap-4", children: [notice ? (_jsx("p", { className: "rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-200", role: "status", children: notice })) : null, _jsxs("div", { className: "grid gap-2", children: [_jsx(Label, { htmlFor: "login-email", children: "Email" }), _jsx(Input, { id: "login-email", name: "email", type: "email", autoComplete: "email", placeholder: "you@example.com", required: true, value: email, onChange: (e) => setEmail(e.target.value) })] }), _jsxs("div", { className: "grid gap-2", children: [_jsx(Label, { htmlFor: "login-password", children: "Password" }), _jsxs("div", { className: "relative", children: [_jsx(Input, { id: "login-password", name: "password", type: showPassword ? "text" : "password", autoComplete: "current-password", required: true, value: password, onChange: (e) => setPassword(e.target.value), className: "pr-10" }), _jsx("button", { type: "button", className: "absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground premium-transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", "aria-label": showPassword ? "Hide password" : "Show password", onClick: () => setShowPassword((prev) => !prev), children: showPassword ? _jsx(EyeOff24Regular, { className: "h-4 w-4" }) : _jsx(Eye24Regular, { className: "h-4 w-4" }) })] }), _jsx("p", { className: "text-xs text-muted-foreground", children: "Use the same password you set during registration." })] }), error ? (_jsx("p", { className: "text-sm text-destructive", role: "alert", children: error })) : null] }), _jsxs(CardFooter, { className: "flex flex-col gap-4", children: [_jsx(Button, { type: "submit", className: "w-full", disabled: loading, "aria-busy": loading, children: loading ? "Signing in..." : "Sign in" }), _jsxs("p", { className: "text-center text-sm text-muted-foreground", children: ["No account?", " ", _jsx(Button, { variant: "link", className: "h-auto p-0", asChild: true, children: _jsx(Link, { to: "/register", children: "Create an account" }) })] })] })] })] }) }));
}

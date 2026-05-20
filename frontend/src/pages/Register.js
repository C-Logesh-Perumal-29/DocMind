import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Eye24Regular, EyeOff24Regular } from "@fluentui/react-icons";
import { Link, useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { getApiErrorMessage } from "../lib/apiError";
export function Register() {
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const submit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            await apiClient.post("/auth/register", { full_name: fullName, email, password });
            navigate("/login");
        }
        catch (err) {
            setError(getApiErrorMessage(err, "Registration failed"));
        }
        finally {
            setLoading(false);
        }
    };
    return (_jsx("div", { className: "relative z-0 flex min-h-screen flex-col items-center justify-center p-4", children: _jsxs(Card, { className: "relative z-10 w-full max-w-md", children: [_jsxs(CardHeader, { className: "space-y-1", children: [_jsx(CardTitle, { className: "hero-gradient-text text-2xl", children: "Create an account" }), _jsx(CardDescription, { children: "Enter your details to create your DocMind workspace." })] }), _jsxs("form", { onSubmit: submit, noValidate: true, children: [_jsxs(CardContent, { className: "grid gap-4", children: [_jsxs("div", { className: "grid gap-2", children: [_jsx(Label, { htmlFor: "register-name", children: "Full name" }), _jsx(Input, { id: "register-name", name: "fullName", autoComplete: "name", placeholder: "Jane Doe", required: true, value: fullName, onChange: (e) => setFullName(e.target.value) })] }), _jsxs("div", { className: "grid gap-2", children: [_jsx(Label, { htmlFor: "register-email", children: "Email" }), _jsx(Input, { id: "register-email", name: "email", type: "email", autoComplete: "email", placeholder: "you@example.com", required: true, value: email, onChange: (e) => setEmail(e.target.value) })] }), _jsxs("div", { className: "grid gap-2", children: [_jsx(Label, { htmlFor: "register-password", children: "Password" }), _jsxs("div", { className: "relative", children: [_jsx(Input, { id: "register-password", name: "password", type: showPassword ? "text" : "password", autoComplete: "new-password", required: true, value: password, onChange: (e) => setPassword(e.target.value), className: "pr-10" }), _jsx("button", { type: "button", className: "absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground premium-transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", "aria-label": showPassword ? "Hide password" : "Show password", onClick: () => setShowPassword((prev) => !prev), children: showPassword ? _jsx(EyeOff24Regular, { className: "h-4 w-4" }) : _jsx(Eye24Regular, { className: "h-4 w-4" }) })] }), _jsx("p", { className: "text-xs text-muted-foreground", children: "Use at least 8 characters for stronger account security." })] }), error ? (_jsx("p", { className: "text-sm text-destructive", role: "alert", children: error })) : null] }), _jsxs(CardFooter, { className: "flex flex-col gap-4", children: [_jsx(Button, { type: "submit", className: "w-full", disabled: loading, "aria-busy": loading, children: loading ? "Creating account..." : "Create account" }), _jsxs("p", { className: "text-center text-sm text-muted-foreground", children: ["Already have an account?", " ", _jsx(Button, { variant: "link", className: "h-auto p-0", asChild: true, children: _jsx(Link, { to: "/login", children: "Sign in" }) })] })] })] })] }) }));
}

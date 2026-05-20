import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Skeleton } from "../components/ui/skeleton";
import { getApiErrorMessage } from "../lib/apiError";
import { useAuthStore } from "../store/authStore";
export function Settings() {
    const setToken = useAuthStore((s) => s.setToken);
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [profileStatusMessage, setProfileStatusMessage] = useState("");
    const [passwordStatusMessage, setPasswordStatusMessage] = useState("");
    const { data, isLoading, isError, error, refetch } = useQuery({
        queryKey: ["auth", "me"],
        queryFn: async () => {
            const response = await apiClient.get("/auth/me");
            return response.data;
        },
        staleTime: 60_000,
    });
    const [fullName, setFullName] = useState("");
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileError, setProfileError] = useState(null);
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [changingPassword, setChangingPassword] = useState(false);
    const [passwordError, setPasswordError] = useState(null);
    useEffect(() => {
        if (!data)
            return;
        setFullName(data.full_name);
    }, [data]);
    useEffect(() => {
        if (!profileStatusMessage)
            return;
        const timer = window.setTimeout(() => setProfileStatusMessage(""), 2800);
        return () => window.clearTimeout(timer);
    }, [profileStatusMessage]);
    useEffect(() => {
        if (!passwordStatusMessage)
            return;
        const timer = window.setTimeout(() => setPasswordStatusMessage(""), 2800);
        return () => window.clearTimeout(timer);
    }, [passwordStatusMessage]);
    const signOut = () => {
        setToken(null);
        navigate("/login", { replace: true });
    };
    const saveProfile = async () => {
        const cleanedName = fullName.trim();
        if (!cleanedName) {
            setProfileError("Full name is required.");
            return;
        }
        setProfileError(null);
        setSavingProfile(true);
        setProfileStatusMessage("");
        try {
            const payload = {
                full_name: cleanedName,
            };
            const response = await apiClient.patch("/users/me", payload);
            queryClient.setQueryData(["auth", "me"], response.data);
            setProfileStatusMessage("Profile updated successfully.");
        }
        catch (err) {
            setProfileError(getApiErrorMessage(err, "Could not update profile"));
        }
        finally {
            setSavingProfile(false);
        }
    };
    const updatePassword = async () => {
        if (!currentPassword || !newPassword || !confirmPassword) {
            setPasswordError("All password fields are required.");
            return;
        }
        if (newPassword.length < 8) {
            setPasswordError("New password must be at least 8 characters.");
            return;
        }
        if (newPassword !== confirmPassword) {
            setPasswordError("New password and confirmation do not match.");
            return;
        }
        setPasswordError(null);
        setChangingPassword(true);
        setPasswordStatusMessage("");
        try {
            const payload = {
                current_password: currentPassword,
                new_password: newPassword,
            };
            await apiClient.post("/users/me/password", payload);
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setPasswordStatusMessage("Password changed. Please sign in again on other devices.");
        }
        catch (err) {
            setPasswordError(getApiErrorMessage(err, "Could not change password"));
        }
        finally {
            setChangingPassword(false);
        }
    };
    return (_jsxs("div", { className: "mx-auto max-w-2xl space-y-8 p-4 py-8 md:p-6", children: [_jsxs("div", { children: [_jsx("h1", { className: "hero-gradient-text text-3xl font-bold tracking-tight", children: "Settings" }), _jsx("p", { className: "mt-1 text-muted-foreground", children: "Manage your profile and account security." })] }), _jsx("p", { className: "sr-only", "aria-live": "polite", children: profileStatusMessage || passwordStatusMessage }), _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Profile" }), _jsx(CardDescription, { children: "Update your personal details." })] }), _jsx(CardContent, { className: "space-y-4", "aria-busy": isLoading || savingProfile, children: isLoading ? (_jsxs("div", { className: "space-y-3", children: [_jsx(Skeleton, { className: "h-5 w-48" }), _jsx(Skeleton, { className: "h-5 w-full" }), _jsx(Skeleton, { className: "h-5 w-64" })] })) : isError ? (_jsxs("div", { className: "space-y-3", children: [_jsx("p", { className: "text-sm text-destructive", role: "alert", children: getApiErrorMessage(error, "Could not load profile") }), _jsx(Button, { type: "button", variant: "outline", size: "sm", onClick: () => refetch(), disabled: isLoading, children: isLoading ? "Retrying..." : "Retry" })] })) : data ? (_jsxs("div", { className: "space-y-4", children: [_jsx("div", { className: "flex items-center gap-3", children: _jsxs("div", { children: [_jsx("p", { className: "text-sm font-medium", children: data.email }), _jsx("p", { className: "text-xs text-muted-foreground", children: data.is_active ? "Active account" : "Inactive account" })] }) }), _jsxs("div", { className: "grid gap-2", children: [_jsx(Label, { htmlFor: "full-name", children: "Full name" }), _jsx(Input, { id: "full-name", value: fullName, onChange: (e) => setFullName(e.target.value), disabled: savingProfile, "aria-invalid": Boolean(profileError) })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-muted-foreground", children: "User ID" }), _jsx("p", { className: "break-all font-mono text-xs", children: data.id })] }), profileError ? (_jsx("p", { className: "text-sm text-destructive", role: "alert", children: profileError })) : null, profileStatusMessage ? (_jsx("div", { className: "rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-300", role: "status", children: profileStatusMessage })) : null, _jsx(Button, { type: "button", onClick: () => void saveProfile(), disabled: savingProfile, children: savingProfile ? "Saving profile..." : "Save profile" })] })) : (_jsx("p", { className: "text-sm text-muted-foreground", children: "No profile data available." })) })] }), _jsxs(Card, { children: [_jsxs(CardHeader, { children: [_jsx(CardTitle, { children: "Security" }), _jsx(CardDescription, { children: "Change your password and secure your account access." })] }), _jsxs(CardContent, { className: "space-y-4", "aria-busy": changingPassword, children: [_jsxs("div", { className: "grid gap-2", children: [_jsx(Label, { htmlFor: "current-password", children: "Current password" }), _jsx(Input, { id: "current-password", type: "password", value: currentPassword, onChange: (e) => setCurrentPassword(e.target.value), disabled: changingPassword })] }), _jsxs("div", { className: "grid gap-2", children: [_jsx(Label, { htmlFor: "new-password", children: "New password" }), _jsx(Input, { id: "new-password", type: "password", value: newPassword, onChange: (e) => setNewPassword(e.target.value), disabled: changingPassword }), _jsx("p", { className: "text-xs text-muted-foreground", children: "Use at least 8 characters and avoid reusing old passwords." })] }), _jsxs("div", { className: "grid gap-2", children: [_jsx(Label, { htmlFor: "confirm-password", children: "Confirm new password" }), _jsx(Input, { id: "confirm-password", type: "password", value: confirmPassword, onChange: (e) => setConfirmPassword(e.target.value), disabled: changingPassword })] }), passwordError ? (_jsx("p", { className: "text-sm text-destructive", role: "alert", children: passwordError })) : null, passwordStatusMessage ? (_jsx("div", { className: "rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-300", role: "status", children: passwordStatusMessage })) : null, _jsx(Button, { type: "button", onClick: () => void updatePassword(), disabled: changingPassword, children: changingPassword ? "Updating password..." : "Change password" })] }), _jsx(CardFooter, { className: "border-t", children: _jsx(Button, { type: "button", variant: "outline", onClick: signOut, children: "Log out" }) })] })] }));
}

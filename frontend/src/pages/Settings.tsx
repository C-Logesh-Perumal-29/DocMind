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
import type { UserProfile } from "../types";
import { useAuthStore } from "../store/authStore";

interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}

interface ProfilePayload {
  full_name: string;
}

export function Settings(): JSX.Element {
  const setToken = useAuthStore((s) => s.setToken);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [profileStatusMessage, setProfileStatusMessage] = useState<string>("");
  const [passwordStatusMessage, setPasswordStatusMessage] = useState<string>("");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: async (): Promise<UserProfile> => {
      const response = await apiClient.get<UserProfile>("/auth/me");
      return response.data;
    },
    staleTime: 60_000,
  });

  const [fullName, setFullName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setFullName(data.full_name);
  }, [data]);

  useEffect(() => {
    if (!profileStatusMessage) return;
    const timer = window.setTimeout(() => setProfileStatusMessage(""), 2800);
    return () => window.clearTimeout(timer);
  }, [profileStatusMessage]);

  useEffect(() => {
    if (!passwordStatusMessage) return;
    const timer = window.setTimeout(() => setPasswordStatusMessage(""), 2800);
    return () => window.clearTimeout(timer);
  }, [passwordStatusMessage]);

  const signOut = (): void => {
    setToken(null);
    navigate("/login", { replace: true });
  };

  const saveProfile = async (): Promise<void> => {
    const cleanedName = fullName.trim();
    if (!cleanedName) {
      setProfileError("Full name is required.");
      return;
    }
    setProfileError(null);
    setSavingProfile(true);
    setProfileStatusMessage("");
    try {
      const payload: ProfilePayload = {
        full_name: cleanedName,
      };
      const response = await apiClient.patch<UserProfile>("/users/me", payload);
      queryClient.setQueryData(["auth", "me"], response.data);
      setProfileStatusMessage("Profile updated successfully.");
    } catch (err) {
      setProfileError(getApiErrorMessage(err, "Could not update profile"));
    } finally {
      setSavingProfile(false);
    }
  };

  const updatePassword = async (): Promise<void> => {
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
      const payload: ChangePasswordPayload = {
        current_password: currentPassword,
        new_password: newPassword,
      };
      await apiClient.post("/users/me/password", payload);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStatusMessage("Password changed. Please sign in again on other devices.");
    } catch (err) {
      setPasswordError(getApiErrorMessage(err, "Could not change password"));
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8 p-4 py-8 md:p-6">
      <div>
        <h1 className="hero-gradient-text text-3xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-muted-foreground">Manage your profile and account security.</p>
      </div>
      <p className="sr-only" aria-live="polite">
        {profileStatusMessage || passwordStatusMessage}
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Update your personal details.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4" aria-busy={isLoading || savingProfile}>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-64" />
            </div>
          ) : isError ? (
            <div className="space-y-3">
              <p className="text-sm text-destructive" role="alert">
                {getApiErrorMessage(error, "Could not load profile")}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading}>
                {isLoading ? "Retrying..." : "Retry"}
              </Button>
            </div>
          ) : data ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-sm font-medium">{data.email}</p>
                  <p className="text-xs text-muted-foreground">{data.is_active ? "Active account" : "Inactive account"}</p>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="full-name">Full name</Label>
                <Input
                  id="full-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={savingProfile}
                  aria-invalid={Boolean(profileError)}
                />
              </div>

              <div>
                <p className="text-xs text-muted-foreground">User ID</p>
                <p className="break-all font-mono text-xs">{data.id}</p>
              </div>
              {profileError ? (
                <p className="text-sm text-destructive" role="alert">
                  {profileError}
                </p>
              ) : null}
              {profileStatusMessage ? (
                <div
                  className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-300"
                  role="status"
                >
                  {profileStatusMessage}
                </div>
              ) : null}
              <Button type="button" onClick={() => void saveProfile()} disabled={savingProfile}>
                {savingProfile ? "Saving profile..." : "Save profile"}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No profile data available.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Security</CardTitle>
          <CardDescription>Change your password and secure your account access.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4" aria-busy={changingPassword}>
          <div className="grid gap-2">
            <Label htmlFor="current-password">Current password</Label>
            <Input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={changingPassword}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="new-password">New password</Label>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={changingPassword}
            />
            <p className="text-xs text-muted-foreground">Use at least 8 characters and avoid reusing old passwords.</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <Input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={changingPassword}
            />
          </div>
          {passwordError ? (
            <p className="text-sm text-destructive" role="alert">
              {passwordError}
            </p>
          ) : null}
          {passwordStatusMessage ? (
            <div
              className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-300"
              role="status"
            >
              {passwordStatusMessage}
            </div>
          ) : null}
          <Button type="button" onClick={() => void updatePassword()} disabled={changingPassword}>
            {changingPassword ? "Updating password..." : "Change password"}
          </Button>
        </CardContent>
        <CardFooter className="border-t">
          <Button type="button" variant="outline" onClick={signOut}>
            Log out
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

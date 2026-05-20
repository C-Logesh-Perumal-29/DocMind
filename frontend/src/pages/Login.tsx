import axios from "axios";
import { Eye24Regular, EyeOff24Regular } from "@fluentui/react-icons";
import { FormEvent, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";

import { apiClient } from "../api/client";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { consumeUnauthorizedMessage } from "../lib/authSession";
import { getApiErrorMessage } from "../lib/apiError";
import { useAuthStore } from "../store/authStore";

export function Login(): JSX.Element {
  const [notice] = useState<string | null>(() => consumeUnauthorizedMessage());
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const setToken = useAuthStore((s) => s.setToken);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const nextFromQuery = searchParams.get("next");
  const from = nextFromQuery || (location.state as { from?: string } | null)?.from || "/dashboard";

  const submit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await apiClient.post<{ access_token: string }>("/auth/login", { email, password });
      setToken(response.data.access_token);
      navigate(from, { replace: true });
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        setError("Invalid email or password.");
      } else {
        setError(getApiErrorMessage(err, "Login failed"));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative z-0 flex min-h-screen flex-col items-center justify-center p-4">
      <Card className="relative z-10 w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="hero-gradient-text text-2xl">Sign in</CardTitle>
          <CardDescription>Use your account credentials to access DocMind.</CardDescription>
        </CardHeader>
        <form onSubmit={submit} noValidate>
          <CardContent className="grid gap-4">
            {notice ? (
              <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-200" role="status">
                {notice}
              </p>
            ) : null}
            <div className="grid gap-2">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground premium-transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff24Regular className="h-4 w-4" /> : <Eye24Regular className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">Use the same password you set during registration.</p>
            </div>
            {error ? (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : null}
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={loading} aria-busy={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              No account?{" "}
              <Button variant="link" className="h-auto p-0" asChild>
                <Link to="/register">Create an account</Link>
              </Button>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}

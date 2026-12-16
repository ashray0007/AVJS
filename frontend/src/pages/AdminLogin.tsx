import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiPost } from "@/lib/api";
import { apiErrorMessage } from "@/lib/format";
import { beginSession } from "@/lib/session";
import type { User } from "@/lib/types";

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from ?? "/admin";

  const mutation = useMutation({
    mutationFn: () => apiPost<User>("/auth/admin/login", { email: email.trim(), password }),
    onSuccess: (user) => {
      beginSession(user);
      toast.success(`Signed in as ${user.full_name}`);
      navigate(from, { replace: true });
    },
    onError: (err) => setError(apiErrorMessage(err)),
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter the admin email and password.");
      return;
    }
    mutation.mutate();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-sidebar px-4 py-10">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader className="items-center text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <CardTitle className="font-heading text-xl">Camp Admin Portal</CardTitle>
            <CardDescription>
              Restricted area — organizers of the Sunday Health Checkup Camp only.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            <form onSubmit={handleSubmit} noValidate className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="admin-login-email">Admin email</Label>
                <Input
                  id="admin-login-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter admin email"
                  className="h-12 text-base"
                  autoComplete="username"
                  data-testid="admin-login-email-input"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="admin-login-password">Password</Label>
                <Input
                  id="admin-login-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Password"
                  className="h-12 text-base"
                  autoComplete="current-password"
                  data-testid="admin-login-password-input"
                />
              </div>
              {error && (
                <p
                  className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
                  role="alert"
                  data-testid="admin-login-error"
                >
                  {error}
                </p>
              )}
              <Button
                type="submit"
                size="lg"
                className="h-12 text-base font-semibold"
                disabled={mutation.isPending}
                data-testid="admin-login-submit-button"
              >
                {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Sign in to admin panel
              </Button>
            </form>
          </CardContent>
        </Card>
        <p className="mt-4 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground"
            data-testid="admin-login-back-link"
          >
            <ArrowLeft className="h-4 w-4" /> Back to patient site
          </Link>
        </p>
      </div>
    </div>
  );
}

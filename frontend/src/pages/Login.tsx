import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { HeartPulse, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiPost } from "@/lib/api";
import { apiErrorMessage } from "@/lib/format";
import { beginSession } from "@/lib/session";
import type { User } from "@/lib/types";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from ?? "/my-appointments";

  const mutation = useMutation({
    mutationFn: () => apiPost<User>("/auth/login", { identifier: identifier.trim(), password }),
    onSuccess: (user) => {
      beginSession(user);
      toast.success(`Welcome back, ${user.full_name.split(" ")[0]}!`);
      navigate(from, { replace: true });
    },
    onError: (err) => setError(apiErrorMessage(err)),
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!identifier.trim() || !password) {
      setError("Enter your mobile number/email and your password.");
      return;
    }
    mutation.mutate();
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-10 md:py-16">
      <div className="grid justify-items-center gap-2 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <HeartPulse className="h-6 w-6" />
        </span>
        <h1 className="font-heading text-2xl font-bold">Welcome back</h1>
        <p className="text-sm text-muted-foreground">Sign in with your mobile number or email ID.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-lg">Patient sign in</CardTitle>
          <CardDescription>Simple and secure — no OTPs, just your password.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="grid gap-5">
            <div className="grid gap-2">
              <Label htmlFor="login-identifier">Mobile number or email ID</Label>
              <Input
                id="login-identifier"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder="9876543210 or you@example.com"
                className="h-12 text-base"
                autoComplete="username"
                data-testid="login-identifier-input"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="login-password">Password</Label>
              <Input
                id="login-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Your password"
                className="h-12 text-base"
                autoComplete="current-password"
                data-testid="login-password-input"
              />
            </div>
            {error && (
              <p
                className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
                role="alert"
                data-testid="login-error"
              >
                {error}
              </p>
            )}
            <Button
              type="submit"
              size="lg"
              className="h-12 text-base font-semibold"
              disabled={mutation.isPending}
              data-testid="login-submit-button"
            >
              {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Sign in
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="text-center text-sm text-muted-foreground">
        New patient?{" "}
        <Link to="/register" className="font-semibold text-primary hover:underline" data-testid="login-register-link">
          Register in one minute
        </Link>
      </p>
    </div>
  );
}

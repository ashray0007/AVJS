import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { HeartPulse, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiPost } from "@/lib/api";
import { apiErrorMessage, digitsOnly } from "@/lib/format";
import { beginSession } from "@/lib/session";
import type { User } from "@/lib/types";

interface RegisterPayload {
  full_name: string;
  password: string;
  phone?: string;
  email?: string;
}

export default function Register() {
  const navigate = useNavigate();
  const [values, setValues] = useState({ full_name: "", phone: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);

  const set = (patch: Partial<typeof values>) => setValues((prev) => ({ ...prev, ...patch }));

  const mutation = useMutation({
    mutationFn: (payload: RegisterPayload) => apiPost<User>("/auth/register", payload),
    onSuccess: (user) => {
      beginSession(user);
      toast.success(`Account created — welcome, ${user.full_name.split(" ")[0]}!`);
      navigate("/book", { replace: true });
    },
    onError: (err) => setError(apiErrorMessage(err)),
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const name = values.full_name.trim();
    const phone = digitsOnly(values.phone);
    const email = values.email.trim();
    if (name.length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!phone && !email) {
      setError("Register with a 10-digit mobile number or an email ID — at least one is needed.");
      return;
    }
    if (phone && phone.length !== 10) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (values.password.length < 6) {
      setError("Choose a password with at least 6 characters.");
      return;
    }
    mutation.mutate({
      full_name: name,
      password: values.password,
      ...(phone ? { phone } : {}),
      ...(email ? { email } : {}),
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-10 md:py-16">
      <div className="grid justify-items-center gap-2 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <HeartPulse className="h-6 w-6" />
        </span>
        <h1 className="font-heading text-2xl font-bold">Create your free account</h1>
        <p className="text-sm text-muted-foreground">
          Register with a mobile number or an email — whichever is easier for you.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-lg">Patient registration</CardTitle>
          <CardDescription>One minute now saves queue time on Sunday morning.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="grid gap-5">
            <div className="grid gap-2">
              <Label htmlFor="register-name">Full name</Label>
              <Input
                id="register-name"
                value={values.full_name}
                onChange={(event) => set({ full_name: event.target.value })}
                placeholder="e.g. Sunita Devi"
                className="h-12 text-base"
                autoComplete="name"
                data-testid="register-name-input"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="register-phone">Mobile number (10 digits)</Label>
              <Input
                id="register-phone"
                inputMode="numeric"
                maxLength={10}
                value={values.phone}
                onChange={(event) => set({ phone: digitsOnly(event.target.value) })}
                placeholder="9876543210"
                className="h-12 text-base"
                autoComplete="tel"
                data-testid="register-phone-input"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="register-email">Email ID (optional)</Label>
              <Input
                id="register-email"
                type="email"
                value={values.email}
                onChange={(event) => set({ email: event.target.value })}
                placeholder="you@example.com"
                className="h-12 text-base"
                autoComplete="email"
                data-testid="register-email-input"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="register-password">Password (min 6 characters)</Label>
              <Input
                id="register-password"
                type="password"
                value={values.password}
                onChange={(event) => set({ password: event.target.value })}
                placeholder="Choose an easy-to-remember password"
                className="h-12 text-base"
                autoComplete="new-password"
                data-testid="register-password-input"
              />
            </div>
            {error && (
              <p
                className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
                role="alert"
                data-testid="register-error"
              >
                {error}
              </p>
            )}
            <Button
              type="submit"
              size="lg"
              className="h-12 text-base font-semibold"
              disabled={mutation.isPending}
              data-testid="register-submit-button"
            >
              {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Create account & book
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link to="/login" className="font-semibold text-primary hover:underline" data-testid="register-login-link">
          Sign in
        </Link>
      </p>
    </div>
  );
}

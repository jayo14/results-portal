import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { homeForRole, useAuthStore } from "@/lib/auth-store";
import type { User } from "@/lib/types";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const setUser = useAuthStore((state) => state.setUser);
  const router = useRouter();
  const [error, setError] = useState("");

  const form = useForm({
    defaultValues: { identifier: "", password: "" },
    onSubmit: async ({ value }) => {
      setError("");
      try {
        const user = await api.post<User>("/auth/login/", value);
        setUser(user);
        router.navigate({ to: homeForRole(user.role), replace: true });
      } catch {
        setError("Invalid credentials. Check your identifier and password.");
      }
    },
  });

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Results Portal</CardTitle>
          <p className="text-sm text-muted-foreground">Sign in with your matric number, staff ID, or email.</p>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              form.handleSubmit();
            }}
          >
            <form.Field
              name="identifier"
              validators={{ onChange: ({ value }) => (!value ? "Identifier is required" : undefined) }}
              children={(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>Identifier</Label>
                  <Input
                    id={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="MAT001 or STF001"
                  />
                  {field.state.meta.errors ? (
                    <p className="text-xs text-destructive">{field.state.meta.errors[0]}</p>
                  ) : null}
                </div>
              )}
            />
            <form.Field
              name="password"
              validators={{ onChange: ({ value }) => (!value ? "Password is required" : undefined) }}
              children={(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>Password</Label>
                  <Input
                    id={field.name}
                    type="password"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                  {field.state.meta.errors ? (
                    <p className="text-xs text-destructive">{field.state.meta.errors[0]}</p>
                  ) : null}
                </div>
              )}
            />
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit" className="w-full">
              Sign in
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
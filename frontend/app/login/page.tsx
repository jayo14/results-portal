"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "@tanstack/react-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MaterialIcon } from "@/components/ui/material-icon";
import { api } from "@/lib/api";
import { homeForRole, useAuthStore } from "@/lib/auth-store";
import type { User } from "@/lib/types";

export default function LoginPage() {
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
        router.replace(homeForRole(user.role));
      } catch {
        setError("Invalid credentials. Check your identifier and password.");
      }
    },
  });

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <MaterialIcon name="school" filled className="text-[22px]" />
            </div>
            <div>
              <CardTitle className="text-2xl">Results Portal</CardTitle>
              <p className="text-xs text-muted-foreground">University Academic Records</p>
            </div>
          </div>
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
                  <div className="flex items-center justify-between">
                    <Label htmlFor={field.name}>Password</Label>
                    <Link
                      href="/forgot-password"
                      className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                    >
                      Forgot password?
                    </Link>
                  </div>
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
            <Button type="submit" className="w-full gap-2">
              <MaterialIcon name="login" className="text-[18px]" />
              Sign in
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
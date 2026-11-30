"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "@tanstack/react-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MaterialIcon } from "@/components/ui/material-icon";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const form = useForm({
    defaultValues: { email: "" },
    onSubmit: async ({ value }) => {
      setError("");
      try {
        await api.post("/auth/forgot-password/", value);
        setSubmitted(true);
      } catch {
        setError("Something went wrong. Please try again.");
      }
    },
  });

  if (submitted) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
        <Card className="w-full max-w-md shadow-sm">
          <CardHeader className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-600 text-white">
                <MaterialIcon name="mark_email_read" filled className="text-[22px]" />
              </div>
              <CardTitle className="text-xl">Check your email</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              If an account with that email exists, we&apos;ve sent a password reset link. Check your inbox and follow the instructions.
            </p>
            <Link href="/login">
              <Button variant="outline" className="w-full gap-2">
                <MaterialIcon name="arrow_back" className="text-[18px]" />
                Back to Sign in
              </Button>
            </Link>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <MaterialIcon name="lock_reset" filled className="text-[22px]" />
            </div>
            <div>
              <CardTitle className="text-2xl">Forgot Password</CardTitle>
              <p className="text-xs text-muted-foreground">Results Portal</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">Enter your email address and we&apos;ll send you a link to reset your password.</p>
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
              name="email"
              validators={{
                onChange: ({ value }) => {
                  if (!value) return "Email is required";
                  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address";
                  return undefined;
                },
              }}
              children={(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>Email address</Label>
                  <Input
                    id={field.name}
                    type="email"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="you@example.com"
                  />
                  {field.state.meta.errors ? (
                    <p className="text-xs text-destructive">{field.state.meta.errors[0]}</p>
                  ) : null}
                </div>
              )}
            />
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit" className="w-full gap-2">
              <MaterialIcon name="send" className="text-[18px]" />
              Send Reset Link
            </Button>
            <div className="text-center">
              <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground underline">
                Back to Sign in
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

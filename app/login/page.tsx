"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);


  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    setError("");
    setMessage("");

    if (isSignUp && (!firstName.trim() || !lastName.trim())) {
      setError("Please enter your first and last name.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (isSignUp) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              first_name: firstName.trim(),
              last_name: lastName.trim(),
            },
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (!data.session) {
          setMessage(
            "Account created, but automatic sign-in is unavailable. Check that email confirmation is disabled in Supabase."
          );
          return;
        }
      } else {
        const { error: loginError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (loginError) {
          setError(loginError.message);
          return;
        }
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-brand-panel">
        <p className="brand">CIS Environmental</p>
        <div className="login-product">
          <p className="login-headline">Understand how much you drive.</p>
          <p className="login-summary">Track odometer readings across your vehicles and see how your mileage compares with your sustainability goal.</p>
        </div>
      </div>
      <div className="login-form-panel">
        <form onSubmit={handleSubmit} aria-labelledby="login-title" className="login-form">
          <header>
            <h1 id="login-title">
              {isSignUp ? "Create an account" : "Sign in"}
            </h1>
            {isSignUp && <p className="mt-2 text-gray-600">Enter your name, email address, and a password.</p>}
          </header>
          {isSignUp && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm">First name</span>
                <input
                  name="firstName"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full rounded border p-2"
                  required
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm">Last name</span>
                <input
                  name="lastName"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full rounded border p-2"
                  required
                />
              </label>
            </div>
          )}

          <label className="block">
            <span className="mb-1.5 block font-medium">Email address</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded border p-2"
              required
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block font-medium">Password</span>
            <input
              type="password"
              name="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded border p-2"
              required
            />
          </label>

          <button type="submit" disabled={isSubmitting} className="w-full rounded bg-green-700 p-2 text-white disabled:opacity-50">
            {isSubmitting ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError("");
              setMessage("");
              setPassword("");
            }}
            className="login-switch w-full text-sm text-green-700 disabled:opacity-50"
          >
            {isSignUp ? <>Already have an account? <span>Sign in</span></> : <>Need an account? <span>Create one</span></>}
          </button>

          {error && <p role="alert" className="text-red-600">{error}</p>}
          {message && <p role="status" className="text-green-700">{message}</p>}
        </form>
      </div>
    </main>
  );
}

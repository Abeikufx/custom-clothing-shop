"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";

type AccountTab = "signin" | "signup";

export default function AccountPage() {
  const router = useRouter();
  const [tab, setTab] = useState<AccountTab>("signin");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");
    const name = String(formData.get("name") || "").trim();

    if (tab === "signup" && !name) {
      setError("Enter your name to create an account.");
      setLoading(false);
      return;
    }
    if (!email) {
      setError("Enter your email address.");
      setLoading(false);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      setLoading(false);
      return;
    }
    if (!password) {
      setError("Enter your password.");
      setLoading(false);
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      setLoading(false);
      return;
    }

    try {
      if (tab === "signup") {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name },
          },
        });

        if (signUpError) throw signUpError;

        setMessage(
          "Account created. Check your email if confirmation is enabled."
        );
      } else {
        const { data, error: signInError } =
          await supabase.auth.signInWithPassword({ email, password });

        if (signInError) throw signInError;
        if (!data.user) throw new Error("Could not load your account.");

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", data.user.id)
          .single();

        if (profileError) throw profileError;

        router.replace(["admin", "owner", "super_admin", "manager", "fulfilment", "support"].includes(profile.role) ? "/admin" : "/dashboard");
      }
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to complete that request."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <StorefrontHeader showSearch={false} />
      <main className="min-h-screen bg-[#eef6f9] px-4 py-8 pb-28 text-[#0c2430] sm:px-6 sm:pb-8 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto mt-4 grid max-w-4xl overflow-hidden rounded-[2rem] bg-white shadow-sm md:grid-cols-2">
          <section className="flex min-h-80 flex-col justify-between bg-[#062033] p-8 text-white sm:p-10">
            <p className="text-xs uppercase tracking-[0.2em] text-[#7ed0e4]">
              Welcome to MARS & CO.
            </p>
            <div>
              <h1 className="font-serif text-4xl leading-tight sm:text-5xl">
                Made to feel like you.
              </h1>
              <p className="mt-4 text-sm leading-6 text-white/75">
                Sign in or create an account to manage your orders.
              </p>
            </div>
            <p className="text-sm text-white/65">
              Thoughtfully made in Ghana.
            </p>
          </section>

          <section className="p-6 sm:p-10">
            <div className="grid grid-cols-2 rounded-full bg-[#eef6f9] p-1 text-center text-sm">
              <button
                type="button"
                onClick={() => {
                  setTab("signin");
                  setError("");
                  setMessage("");
                }}
                className={`rounded-full px-3 py-2 ${
                  tab === "signin" ? "bg-white shadow-sm" : ""
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("signup");
                  setError("");
                  setMessage("");
                }}
                className={`rounded-full px-3 py-2 ${
                  tab === "signup" ? "bg-white shadow-sm" : ""
                }`}
              >
                Sign up
              </button>
            </div>

            <h2 className="mt-8 font-serif text-3xl">
              {tab === "signup" ? "Create your account" : "Welcome back"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              {tab === "signup"
                ? "Join us to keep track of your orders."
                : "Sign in to see your account and orders."}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {tab === "signup" && (
                <label className="block text-sm">
                  Your name
                  <input
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Your name"
                    className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-[#0d6e8a]"
                  />
                </label>
              )}

              <label className="block text-sm">
                Email address
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-[#0d6e8a]"
                />
              </label>

              <label className="block text-sm">
                Password
                <span className="relative block">
                  <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  minLength={6}
                  autoComplete={
                    tab === "signup" ? "new-password" : "current-password"
                  }
                  placeholder="Enter your password"
                  className="mt-2 w-full rounded-xl border border-stone-300 py-3 pl-4 pr-14 outline-none focus:border-[#0d6e8a]"
                />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 mt-1 -translate-y-1/2 p-2 text-stone-500"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                      <circle cx="12" cy="12" r="3" />
                      {showPassword && <path d="M4 4l16 16" />}
                    </svg>
                  </button>
                </span>
              </label>

              {error && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              {message && (
                <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#0d6e8a] px-5 py-3.5 text-sm text-white transition hover:bg-[#0a3a52] disabled:opacity-60"
              >
                {loading
                  ? "Please wait..."
                  : tab === "signup"
                    ? "Create account"
                    : "Sign in"}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                void supabase.auth.signInWithOAuth({
                  provider: "google",
                  options: {
                    redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
                  },
                });
              }}
              className="mt-4 w-full rounded-full border border-[#0d6e8a]/25 px-5 py-3.5 text-sm"
            >
              Continue with Google
            </button>
          </section>
        </div>
      </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
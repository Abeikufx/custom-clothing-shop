"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { safeInternalPath } from "@/lib/safe-path";

type AccountTab = "signin" | "signup";

const REASON_MESSAGES: Record<string, string> = {
  wishlist: "Sign in to save this piece to your wishlist.",
  checkout: "Sign in to complete checkout.",
  custom: "Sign in so we can save and review your custom order.",
  review: "Sign in to rate this product and leave a comment.",
  account: "Sign in to view your account and orders.",
};

function AccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeInternalPath(searchParams.get("next"));
  const reason = searchParams.get("reason") ?? "";
  const reasonMessage = REASON_MESSAGES[reason] ?? "";
  const [tab, setTab] = useState<AccountTab>("signin");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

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

        router.replace(
          profile.role === "admin" ? "/admin" : nextPath || "/dashboard"
        );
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
      <main className="min-h-screen bg-[#f7f3eb] px-4 py-8 text-[#29251f] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto mt-4 grid max-w-4xl overflow-hidden rounded-[2rem] bg-white shadow-sm md:grid-cols-2">
          <section className="flex min-h-80 flex-col justify-between bg-[#343d30] p-8 text-white sm:p-10">
            <p className="text-xs uppercase tracking-[0.2em] text-[#d4c4a8]">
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
            <div className="grid grid-cols-2 rounded-full bg-[#f2eee6] p-1 text-center text-sm">
              <button
                type="button"
                onClick={() => {
                  setTab("signin");
                  setError("");
                  setMessage("");
                }}
                className={`rounded-full px-3 py-2 transition hover:bg-white/70 ${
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
                className={`rounded-full px-3 py-2 transition hover:bg-white/70 ${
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
              {reasonMessage ||
                (tab === "signup"
                  ? "Join us to keep track of your orders."
                  : "Sign in to see your account and orders.")}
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
                    className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-[#806d53]"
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
                  className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-[#806d53]"
                />
              </label>

              <label className="block text-sm">
                Password
                <input
                  name="password"
                  type="password"
                  minLength={6}
                  autoComplete={
                    tab === "signup" ? "new-password" : "current-password"
                  }
                  placeholder="Enter your password"
                  className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-[#806d53]"
                />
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
                className="w-full rounded-full bg-[#343d30] px-5 py-3.5 text-sm text-white transition hover:bg-[#252c22] disabled:opacity-60"
              >
                {loading
                  ? "Please wait..."
                  : tab === "signup"
                    ? "Create account"
                    : "Sign in"}
              </button>
            </form>
          </section>
        </div>
      </div>
      </main>
      <StorefrontFooter />
    </>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <>
          <StorefrontHeader showSearch={false} />
          <main className="min-h-screen bg-[#f7f3eb] px-6 py-12 text-sm text-stone-600">
            Loading account...
          </main>
          <StorefrontFooter />
        </>
      }
    >
      <AccountContent />
    </Suspense>
  );
}

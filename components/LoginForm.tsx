"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { useToast } from "./Toast";

type Mode = "login" | "signup";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { push } = useToast();

  const rawNext = searchParams.get("next");
  const next =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/";

  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setError(null);
    setNotice(null);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) return;

    setError(null);
    setNotice(null);

    if (!isSupabaseConfigured) {
      setError(
        "Supabase is not configured. Add your keys to .env.local and restart the dev server.",
      );
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    const supabase = getSupabase();
    setSubmitting(true);

    try {
      if (mode === "signup") {
        const cleanUsername = username.trim();
        if (cleanUsername.length < 3) {
          setError("Username must be at least 3 characters.");
          return;
        }
        if (cleanUsername.length > 32) {
          setError("Username must be 32 characters or fewer.");
          return;
        }

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { username: cleanUsername } },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (!data.session) {
          setNotice(
            "Account created. Check your inbox to confirm your email, then log in.",
          );
          setMode("login");
          return;
        }

        push({
          title: "Welcome to Auralis",
          description: `Signed up as ${cleanUsername}`,
          tone: "success",
        });
        router.replace(next);
        router.refresh();
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      push({
        title: "Welcome back",
        description: "Your sound is waiting.",
        tone: "success",
      });
      router.replace(next);
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6 pt-2 lg:grid-cols-[1.05fr_1fr] lg:items-stretch lg:gap-8 lg:pt-8">
      {/* Cover panel */}
      <div className="relative hidden overflow-hidden rounded-2xl border-2 border-ink bg-vermilion p-8 text-paper shadow-[8px_8px_0_0_#15130f] lg:flex lg:flex-col">
        <div className="label-mono flex items-center justify-between text-paper/70">
          <span>Welcome to Auralis</span>
          <span>Est. 2026</span>
        </div>

        <h1 className="mt-8 font-serif text-[3.4rem] leading-[0.92] tracking-tight">
          Music that
          <br />
          <span className="italic text-mustard">moves</span> with you.
        </h1>

        <p className="mt-5 max-w-sm text-sm leading-relaxed text-paper/80">
          Search the catalogue, keep a library of everything you love, and bring
          your own MP3s along for the ride.
        </p>

        <ul className="mt-8 space-y-3">
          {[
            "Unlimited playlists, built your way",
            "Like tracks and pick up where you left off",
            "Upload your own audio to a private vault",
            "A player that feels alive on every screen",
          ].map((item, index) => (
            <motion.li
              key={item}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + index * 0.07 }}
              className="flex items-center gap-3 text-sm text-paper"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-ink bg-paper text-vermilion">
                <Check className="h-3.5 w-3.5" />
              </span>
              {item}
            </motion.li>
          ))}
        </ul>

        <div className="mt-auto flex items-end justify-between pt-8">
          <div className="flex items-center gap-3">
            <div className="relative h-16 w-16">
              <div className="animate-spin-vinyl h-full w-full rounded-full border-2 border-ink bg-paper">
                <div className="absolute inset-[8%] rounded-full bg-[repeating-radial-gradient(circle_at_50%_50%,rgba(21,19,15,0.22)_0_1px,transparent_1px_5px)]" />
                <div className="absolute inset-[34%] rounded-full border border-ink bg-vermilion" />
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold">Powered by the official player</p>
              <p className="label-mono mt-1 text-paper/60">
                YouTube Music search · Supabase
              </p>
            </div>
          </div>
          <span className="rotate-6 rounded-full border-2 border-ink bg-mustard px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-ink shadow-[3px_3px_0_0_#15130f]">
            33⅓ RPM
          </span>
        </div>
      </div>

      {/* Auth card */}
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-full rounded-2xl border-2 border-ink bg-paper-3 p-6 text-ink shadow-[8px_8px_0_0_#15130f] sm:p-8"
      >
        <div className="flex items-baseline justify-between lg:hidden">
          <span className="font-serif text-2xl tracking-tight">
            Auralis<span className="text-vermilion">.</span>
          </span>
          <span className="label-mono text-ink-soft">Listening room</span>
        </div>

        <h2 className="mt-6 font-serif text-3xl leading-tight lg:mt-0">
          {mode === "login" ? "Welcome back." : "Create your account."}
        </h2>
        <p className="mt-1.5 text-sm text-ink-soft">
          {mode === "login"
            ? "Pick up right where your last track ended."
            : "One account for your likes, playlists and uploads."}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl border border-ink/20 bg-paper p-1">
          {(["login", "signup"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => switchMode(option)}
              className={cn(
                "relative rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                mode === option ? "text-paper" : "text-ink/50 hover:text-ink",
              )}
            >
              {mode === option ? (
                <motion.span
                  layoutId="auth-tab"
                  className="absolute inset-0 rounded-lg bg-ink"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              ) : null}
              <span className="relative z-10">
                {option === "login" ? "Log in" : "Sign up"}
              </span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <AnimatePresence initial={false}>
            {mode === "signup" ? (
              <motion.div
                key="username"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <label className="block text-xs font-medium text-ink-soft">
                  Username
                  <div className="relative mt-1.5">
                    <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
                    <input
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                      autoComplete="username"
                      maxLength={32}
                      placeholder="melody_maker"
                      className="w-full rounded-xl border border-ink/20 bg-paper py-2.5 pl-10 pr-3.5 text-sm text-ink outline-none transition-colors placeholder:text-ink/30 focus:border-ink"
                    />
                  </div>
                </label>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <label className="block text-xs font-medium text-ink-soft">
            Email
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
                placeholder="you@example.com"
                className="w-full rounded-xl border border-ink/20 bg-paper py-2.5 pl-10 pr-3.5 text-sm text-ink outline-none transition-colors placeholder:text-ink/30 focus:border-ink"
              />
            </div>
          </label>

          <label className="block text-xs font-medium text-ink-soft">
            Password
            <div className="relative mt-1.5">
              <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
                minLength={6}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-ink/20 bg-paper py-2.5 pl-10 pr-11 text-sm text-ink outline-none transition-colors placeholder:text-ink/30 focus:border-ink"
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink/40 transition-colors hover:text-ink"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </label>

          <AnimatePresence>
            {error ? (
              <motion.p
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-xl border border-vermilion/50 bg-vermilion/10 px-3.5 py-2.5 text-xs leading-relaxed text-ink"
              >
                {error}
              </motion.p>
            ) : null}
            {notice ? (
              <motion.p
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-xl border border-leaf/50 bg-leaf/10 px-3.5 py-2.5 text-xs leading-relaxed text-ink"
              >
                {notice}
              </motion.p>
            ) : null}
          </AnimatePresence>

          <motion.button
            type="submit"
            disabled={submitting}
            whileTap={{ scale: 0.99 }}
            className="btn-accent w-full rounded-xl py-3 text-sm disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                {mode === "login" ? "Log in" : "Create account"}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </motion.button>
        </form>

        <p className="mt-5 text-center text-[11px] text-ink-soft">
          No credit card. Your library stays yours.
        </p>

        <p className="mt-4 text-center text-xs text-ink-soft">
          Just browsing?{" "}
          <Link
            href="/"
            className="font-semibold text-vermilion underline decoration-2 underline-offset-2"
          >
            Explore without an account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

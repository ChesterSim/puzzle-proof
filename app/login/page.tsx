"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Logo, bottom, focus, page, primary } from "../ui";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}/auth/callback` },
    });
    if (error) {
      setError(error.message);
      setState("error");
    } else {
      setState("sent");
    }
  }

  if (state === "sent") {
    return (
      <main className={page}>
        <Logo />
        <div className="mt-10 flex flex-col gap-3 motion-safe:animate-enter">
          <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight text-balance">Check your inbox</h1>
          <p className="text-stone-600">
            We sent a sign-in link to <span className="font-semibold text-stone-900">{email}</span>. Open it on this device.
          </p>
        </div>
        <button
          onClick={() => setState("idle")}
          className={`mt-6 self-start rounded-lg font-semibold underline underline-offset-4 ${focus}`}
        >
          Use a different email
        </button>
      </main>
    );
  }

  const invalid = state === "error";
  return (
    <main className={page}>
      <Logo />
      <div className="mt-10 flex flex-col gap-3 motion-safe:animate-enter">
        <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight text-balance">Prove you finished it.</h1>
        <p className="text-stone-600">Snap your finished jigsaw and get a verified record that every piece is in place.</p>
      </div>
      <form onSubmit={onSubmit} className={bottom}>
        <div className="flex flex-col">
          <label htmlFor="email" className="mb-1.5 text-sm font-semibold">Email</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={invalid}
            aria-describedby={invalid ? "email-error" : undefined}
            className={`h-13 rounded-2xl border bg-white px-4 text-base placeholder:text-stone-500 ${invalid ? "border-rose-600" : "border-stone-300"} ${focus}`}
          />
          {invalid && <p id="email-error" role="alert" className="mt-1.5 text-sm text-rose-700">{error}</p>}
        </div>
        <button disabled={state === "sending"} className={primary}>
          {state === "sending" ? "Sending…" : "Email me a link"}
        </button>
        <p className="text-center text-sm text-stone-600">No password needed.</p>
      </form>
    </main>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { primary } from "../../ui";

export default function RetryButton({ id, icon }: { id: string; icon: React.ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function retry() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? "Could not check the photo. Try again later.");
      } else {
        router.refresh();
      }
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {error && <p role="alert" className="text-center text-sm text-rose-700">{error}</p>}
      <button onClick={retry} disabled={busy} className={primary}>
        {!busy && icon}
        {busy ? "Checking…" : "Try again"}
      </button>
    </>
  );
}

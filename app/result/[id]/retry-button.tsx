"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RetryButton({ id }: { id: string }) {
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
    <div className="flex flex-col gap-2">
      <button
        onClick={retry}
        disabled={busy}
        className="rounded-lg bg-black px-4 py-4 text-lg font-semibold text-white disabled:opacity-50"
      >
        {busy ? "Checking..." : "Check again"}
      </button>
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </div>
  );
}

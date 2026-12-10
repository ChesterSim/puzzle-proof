"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const MAX_EDGE = 1600;
const TARGET_BYTES = 1024 * 1024;
const MAX_BYTES = 5 * 1024 * 1024;
const VERIFY_TIMEOUT_MS = 60_000;

type Step = "insert" | "upload" | "verify";
type Failure = { message: string; retry: boolean };

const OFFLINE = "You are offline. Check your connection and try again.";

async function resize(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  let blob: Blob | null = null;
  for (const quality of [0.85, 0.7, 0.55]) {
    blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
    if (!blob) throw new Error("Could not read this photo.");
    if (blob.size <= TARGET_BYTES) break;
  }
  return blob!;
}

export default function CapturePage() {
  const router = useRouter();
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  // Survives retries so we resume at the step that failed.
  const job = useRef<{ id: string; userId: string; path: string; done: Step[] } | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFailure(null);
    setBusy("Preparing your photo...");
    try {
      const out = await resize(file);
      setBlob(out);
      setPreview(URL.createObjectURL(out));
      job.current = null;
    } catch {
      setFailure({ message: "We could not read this photo. Try another one.", retry: false });
    } finally {
      setBusy(null);
    }
  }

  function retake() {
    setBlob(null);
    setPreview(null);
    setFailure(null);
    job.current = null;
  }

  async function submit() {
    if (!blob) return;
    setFailure(null);
    if (blob.size > MAX_BYTES) {
      setFailure({ message: "This photo is too large. Retake it or choose a smaller one.", retry: false });
      return;
    }
    if (!navigator.onLine) {
      setFailure({ message: OFFLINE, retry: true });
      return;
    }

    const supabase = createClient();
    try {
      if (!job.current) {
        setBusy("Getting ready...");
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          router.push("/login");
          return;
        }
        const id = crypto.randomUUID();
        job.current = { id, userId: user.id, path: `${user.id}/${id}.jpg`, done: [] };
      }
      const { id, userId, path, done } = job.current;

      if (!done.includes("insert")) {
        setBusy("Saving...");
        const { error } = await supabase
          .from("verifications")
          .insert({ id, user_id: userId, photo_path: path, status: "pending" });
        if (error) throw { step: "insert", message: "We could not save your check. Try again." };
        done.push("insert");
      }

      if (!done.includes("upload")) {
        setBusy("Uploading your photo...");
        const { error } = await supabase.storage
          .from("puzzle-photos")
          .upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw { step: "upload", message: "Your photo did not upload. Try again." };
        done.push("upload");
      }

      setBusy("Checking your puzzle...");
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
        signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
      });
      if (res.status === 429) {
        setFailure({ message: "You have reached 20 checks this hour. Try again later.", retry: false });
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw { step: "verify", message: body.error || "We could not check your puzzle. Try again." };
      }
      router.push(`/result/${id}`);
    } catch (err) {
      setFailure({ message: errorMessage(err), retry: true });
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col gap-4 p-6">
      <Link href="/" className="py-2 text-gray-600 underline">← Home</Link>
      <h1 className="text-3xl font-bold">Take the photo</h1>

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPick} />
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPick} />

      {preview ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Your puzzle photo" className="w-full rounded-lg border border-gray-200" />
          <p className="text-sm text-gray-600">Size: {Math.round(blob!.size / 1024)} KB</p>
        </>
      ) : (
        <p className="text-gray-600">Take a photo of your finished puzzle from straight above.</p>
      )}

      {busy && <p role="status" className="py-2 text-center text-lg font-semibold">{busy}</p>}

      {failure && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-800">
          <p>{failure.message}</p>
          {failure.retry && (
            <button onClick={submit} className="mt-3 w-full rounded-lg bg-red-700 px-4 py-3 font-semibold text-white">
              Retry
            </button>
          )}
        </div>
      )}

      {!busy && (preview ? (
        <div className="flex gap-3">
          <button onClick={retake} className="flex-1 rounded-lg border border-gray-300 px-4 py-4 text-lg font-semibold">
            Retake
          </button>
          <button onClick={submit} className="flex-1 rounded-lg bg-black px-4 py-4 text-lg font-semibold text-white">
            Submit
          </button>
        </div>
      ) : (
        <>
          <button onClick={() => cameraRef.current?.click()} className="rounded-lg bg-black px-4 py-4 text-lg font-semibold text-white">
            Take photo
          </button>
          <button onClick={() => fileRef.current?.click()} className="rounded-lg border border-gray-300 px-4 py-4 text-lg font-semibold">
            Choose a file
          </button>
        </>
      ))}
    </main>
  );
}

function errorMessage(err: unknown): string {
  if (!navigator.onLine || err instanceof TypeError) return OFFLINE;
  if (err instanceof DOMException && (err.name === "TimeoutError" || err.name === "AbortError")) {
    return "Checking took too long. Try again.";
  }
  if (err && typeof err === "object" && "message" in err) return String(err.message);
  return "Something went wrong. Try again.";
}

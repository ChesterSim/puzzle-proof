"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowCounterClockwiseIcon, CameraIcon, CheckIcon, PuzzlePieceIcon } from "@phosphor-icons/react/ssr";
import { createClient } from "@/lib/supabase/client";
import { PhotoFrame, Spinner, TopBar, VerdictHeader, bottom, card, page, primary, secondary } from "../ui";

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
  const [phase, setPhase] = useState<"prepare" | "upload" | "verify" | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  // Survives retries so we resume at the step that failed.
  const job = useRef<{ id: string; userId: string; path: string; done: Step[] } | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFailure(null);
    setPhase("prepare");
    try {
      const out = await resize(file);
      setBlob(out);
      setPreview(URL.createObjectURL(out));
      job.current = null;
    } catch {
      setFailure({ message: "We could not read this photo. Try another one.", retry: false });
    } finally {
      setPhase(null);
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
        setPhase("upload");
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
        setPhase("upload");
        const { error } = await supabase
          .from("verifications")
          .insert({ id, user_id: userId, photo_path: path, status: "pending" });
        if (error) throw { step: "insert", message: "We could not save your check. Try again." };
        done.push("insert");
      }

      if (!done.includes("upload")) {
        setPhase("upload");
        const { error } = await supabase.storage
          .from("puzzle-photos")
          .upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw { step: "upload", message: "Your photo did not upload. Try again." };
        done.push("upload");
      }

      setPhase("verify");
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
      setPhase(null);
    }
  }

  return (
    <main className={page}>
      <TopBar href="/" kind="close" title={preview ? "Check your photo" : "Take a photo"} />

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPick} />
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPick} />

      {failure ? (
        <>
          {preview && <PhotoFrame src={preview} alt="Your puzzle photo" className="mx-auto mb-6 w-44" />}
          <div role="alert"><VerdictHeader status="error" message={failure.message} /></div>
          <div className={bottom}>
            {failure.retry && (
              <button onClick={submit} className={primary}>
                <ArrowCounterClockwiseIcon weight="bold" size={20} />
                Try again
              </button>
            )}
            <button onClick={retake} className={failure.retry ? secondary : primary}>Retake photo</button>
          </div>
        </>
      ) : (
        <>
          {preview ? (
            <PhotoFrame src={preview} alt="Your puzzle photo" className={phase ? "opacity-60" : ""} />
          ) : (
            <div className="rounded-2xl bg-[#D6C3A5] p-3">
              <div className="grid aspect-[4/3] place-items-center rounded-lg bg-stone-50/40 text-stone-700">
                {phase === "prepare" ? <Spinner label="Preparing your photo" /> : <PuzzlePieceIcon weight="bold" size={20} />}
              </div>
            </div>
          )}

          {phase === "upload" || phase === "verify" ? (
            <div className="mt-6 flex flex-col gap-3">
              <h2 className="text-lg font-semibold tracking-tight">Checking your puzzle…</h2>
              <ol className={`${card} flex flex-col gap-3`}>
                <li className="flex items-center gap-3">
                  {phase === "upload" ? <Spinner label="Uploading" /> : <CheckIcon weight="bold" size={20} className="text-emerald-600" />}
                  {phase === "upload" ? "Uploading photo" : "Photo uploaded"}
                </li>
                <li className={`flex items-center gap-3 ${phase === "upload" ? "text-stone-600" : ""}`}>
                  {phase === "verify" ? <Spinner label="Checking pieces" /> : <span className="size-5 rounded-full border-[3px] border-stone-200" />}
                  Checking pieces
                </li>
              </ol>
            </div>
          ) : (
            <ul className="mt-6 flex flex-col gap-3">
              {["Whole puzzle in frame, edges included", "Even light, no glare"].map((tip) => (
                <li key={tip} className="flex items-center gap-3">
                  <CheckIcon weight="bold" size={20} className="text-emerald-600" />
                  {tip}
                </li>
              ))}
            </ul>
          )}

          <div className={bottom}>
            {preview ? (
              <div className="flex gap-2.5">
                <button onClick={retake} disabled={!!phase} className={`${secondary} flex-1`}>Retake</button>
                <button onClick={submit} disabled={!!phase} className={`${primary} flex-2`}>Submit</button>
              </div>
            ) : (
              <>
                <button onClick={() => cameraRef.current?.click()} disabled={!!phase} className={primary}>
                  <CameraIcon weight="bold" size={20} />
                  Take photo
                </button>
                <button onClick={() => fileRef.current?.click()} disabled={!!phase} className={secondary}>Choose a file</button>
              </>
            )}
          </div>
        </>
      )}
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

import Image from "next/image";
import Link from "next/link";
import { CaretLeftIcon, CaretRightIcon, CheckIcon, PuzzlePieceIcon, WarningCircleIcon, XIcon } from "@phosphor-icons/react/ssr";
import type { Verification } from "@/lib/database.types";
import { verdicts } from "./result/verdict-label";

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2";
export const focus = `${ring} focus-visible:outline-stone-900`;
const button = `flex h-13 w-full items-center justify-center gap-2 rounded-2xl font-semibold transition duration-200 motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0 motion-safe:active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${ring}`;
export const primary = `${button} bg-stone-900 text-stone-50 shadow-sm shadow-stone-900/20 hover:bg-stone-800 hover:shadow-md focus-visible:outline-stone-900`;
export const secondary = `${button} border border-stone-300 bg-white text-stone-900 hover:border-stone-400 hover:bg-stone-100 focus-visible:outline-stone-900`;
export const inverse = `${button} bg-stone-50 text-stone-900 hover:bg-white focus-visible:outline-stone-50`;
export const card = "rounded-2xl border border-stone-200 bg-white p-4";
export const page = "mx-auto flex min-h-dvh w-full max-w-md flex-col bg-stone-50 px-6 pt-5 pb-6";
export const bottom = "mt-auto flex flex-col gap-2.5 pt-6 pb-[env(safe-area-inset-bottom)]";

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-stone-900 text-stone-50">
        <PuzzlePieceIcon weight="bold" size={20} />
      </span>
      Proof of Puzzle
    </span>
  );
}

export function TopBar({ href, kind, title }: { href: string; kind: "back" | "close"; title: string }) {
  const Icon = kind === "back" ? CaretLeftIcon : XIcon;
  return (
    <div className="mb-3 flex h-11 items-center gap-2">
      <Link href={href} aria-label={kind === "back" ? "Back" : "Close"} className={`-ml-2.5 grid size-11 place-items-center rounded-2xl ${focus}`}>
        <Icon weight="bold" size={20} />
      </Link>
      <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
    </div>
  );
}

export function PhotoFrame({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return (
    <div className={`rounded-2xl bg-[#D6C3A5] p-3 ${className}`}>
      {/* Signed and blob URLs: skip the optimizer. */}
      <Image src={src} alt={alt} width={1600} height={1200} unoptimized className="h-auto w-full rounded-lg object-cover shadow-md shadow-stone-900/25" />
    </div>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <span role="status" className="block size-5 shrink-0 rounded-full border-[3px] border-stone-200 border-t-stone-900 motion-safe:animate-spin">
      <span className="sr-only">{label}</span>
    </span>
  );
}

function Badge({ status }: { status: Verification["status"] }) {
  const v = verdicts[status];
  return <span className={`self-start rounded-full px-2.5 py-0.5 text-xs font-semibold ${v.tone.badge}`}>{v.badge}</span>;
}

const dateFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function HistoryRow({ row, url }: { row: Verification; url?: string | null }) {
  return (
    <Link href={`/result/${row.id}`} className={`group flex items-center gap-3.5 rounded-2xl border border-stone-200 bg-white p-3 transition duration-200 hover:border-stone-300 hover:shadow-md hover:shadow-stone-900/5 motion-safe:hover:-translate-y-0.5 ${focus}`}>
      <span className="size-12 shrink-0 overflow-hidden rounded-lg bg-stone-200">
        {url && <Image src={url} alt="" width={48} height={48} unoptimized className="size-12 object-cover transition duration-300 motion-safe:group-hover:scale-[1.03]" />}
      </span>
      <span className="flex flex-1 flex-col gap-1">
        <span className="text-[15px] font-semibold">{dateFormat.format(new Date(row.created_at))}</span>
        <Badge status={row.status} />
      </span>
      <CaretRightIcon weight="bold" size={20} className="text-stone-500 transition motion-safe:group-hover:translate-x-0.5" />
    </Link>
  );
}

const verdictIcons = { verified: CheckIcon, incomplete: WarningCircleIcon, not_puzzle: XIcon, error: WarningCircleIcon, pending: WarningCircleIcon };

export function VerdictHeader({ status, message }: { status: Verification["status"]; message?: string }) {
  const v = verdicts[status];
  const Icon = verdictIcons[status];
  return (
    <div className="flex flex-col items-center gap-2 text-center motion-safe:animate-enter">
      <span className={`mb-2 grid size-14 place-items-center rounded-full ${v.tone.soft} ${v.tone.text}`}>
        <Icon weight="bold" size={28} />
      </span>
      <h1 className={`text-2xl font-semibold tracking-tight text-balance ${v.tone.text}`}>{v.title}</h1>
      <p className="text-pretty text-stone-600">{message ?? v.message}</p>
    </div>
  );
}

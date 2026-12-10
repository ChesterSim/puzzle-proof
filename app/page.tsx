import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl font-bold">Proof of Puzzle</h1>
      <p className="text-gray-600">Signed in as {user?.email}</p>
      <Link href="/capture" className="rounded-lg bg-black px-4 py-4 text-center text-lg font-semibold text-white">
        Verify a puzzle
      </Link>
      <Link href="/puzzles" className="rounded-lg border border-gray-300 px-4 py-4 text-center text-lg font-semibold">
        My puzzles
      </Link>
      <form action="/auth/signout" method="post">
        <button className="w-full py-3 text-gray-600 underline">Sign out</button>
      </form>
    </main>
  );
}

import { createClient } from "@/lib/supabase/server";

/** The user's checks, newest first, each with a signed photo URL. */
export async function listPuzzles(limit?: number) {
  const supabase = await createClient();
  let query = supabase.from("verifications").select("*").order("created_at", { ascending: false });
  if (limit) query = query.limit(limit);
  const { data: rows } = await query;
  const list = rows ?? [];

  const { data: signed } = list.length
    ? await supabase.storage.from("puzzle-photos").createSignedUrls(list.map((r) => r.photo_path), 600)
    : { data: [] };
  const urls = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  return list.map((row) => ({ row, url: urls.get(row.photo_path) }));
}

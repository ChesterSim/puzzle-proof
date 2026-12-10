import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getOpenAI } from "@/lib/openai";
import { verdict } from "@/lib/verdict";
import type { Json } from "@/lib/database.types";

export const maxDuration = 60;

const MODEL = "gpt-6-luna";
const HOURLY_LIMIT = 20;
const Body = z.object({ id: z.uuid() });

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const threshold = (v: string | undefined) => {
  const n = Number(v);
  return v && Number.isFinite(n) ? n : 0.8;
};

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("The request is missing a valid verification id.", 400);
  const { id } = parsed.data;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("Please sign in again.", 401);

  // RLS limits this to the user's own rows.
  const { data: row } = await supabase.from("verifications").select("*").eq("id", id).maybeSingle();
  if (!row) return fail("We could not find that photo.", 404);
  if (row.status === "verified" || row.status === "incomplete" || row.status === "not_puzzle") {
    return NextResponse.json({
      status: row.status,
      is_puzzle_prob: row.is_puzzle_prob,
      is_complete_prob: row.is_complete_prob,
    });
  }

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("verifications")
    .select("id", { count: "exact", head: true })
    .gte("created_at", since);
  if ((count ?? 0) > HOURLY_LIMIT) {
    return fail("You have reached 20 checks this hour. Try again later.", 429);
  }

  const { data: signed } = await supabase.storage.from("puzzle-photos").createSignedUrl(row.photo_path, 300);
  const admin = createAdminClient();
  if (!signed) return fail("We could not find the uploaded photo. Please upload it again.", 400);

  let decision;
  try {
    decision = await getOpenAI().decisions.create({
      model: MODEL,
      input: [{
        role: "user",
        content: [
          { type: "input_text", text: "A user submitted this photo as proof they finished a jigsaw puzzle." },
          { type: "input_image", image_url: signed.signedUrl },
        ],
      }],
      questions: [
        {
          type: "predicate",
          name: "is_jigsaw_puzzle",
          instructions: "Is the main subject of this photo a jigsaw puzzle made of interlocking pieces, rather than a printed picture, poster or screen?",
        },
        {
          type: "predicate",
          name: "is_complete",
          instructions: "Is the jigsaw puzzle fully assembled, with every piece in place and no gaps, holes or missing pieces anywhere, including the edges?",
        },
      ],
    });
  } catch (e) {
    await admin
      .from("verifications")
      .update({ status: "error", raw_response: { error: e instanceof Error ? e.message : String(e) }, model: MODEL })
      .eq("id", id);
    return fail("The photo check did not finish. Please try again.", 502);
  }

  const result = verdict(decision.answers, {
    puzzle: threshold(process.env.VERIFY_PUZZLE_THRESHOLD),
    complete: threshold(process.env.VERIFY_COMPLETE_THRESHOLD),
  });
  const { error } = await admin
    .from("verifications")
    .update({ ...result, raw_response: decision as unknown as Json, model: decision.model })
    .eq("id", id);
  if (error) return fail("We checked the photo but could not save the result. Please try again.", 500);

  return NextResponse.json(result);
}

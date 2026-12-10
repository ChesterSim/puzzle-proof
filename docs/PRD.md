Proof of Puzzle: MVP PRD
10 Dec 2026 · @Chester Sim
Overview
Proof of Puzzle is a mobile-first web app. A signed-in user photographs a finished jigsaw puzzle, and the app verifies two things: that the photo shows a jigsaw puzzle, and that the puzzle is complete with no missing pieces. Every photo and its verdict are stored against the user's account.
MVP goal: a deployed Vercel URL where a user can sign in on a phone, take a photo, get a pass or fail verdict in seconds, and see their past submissions.
Later, out of MVP scope: an owned puzzle collection, friends, and lending or renting puzzles.
User and core flow
The user is a jigsaw hobbyist on a phone who wants proof that they finished a puzzle.
1.  Open the app URL on a phone and sign in with an email magic link.
2.  Tap Verify a puzzle. The phone's rear camera opens.
3.  Take the photo, then review the preview and choose Retake or Submit.
4.  Wait a few seconds while the app checks the photo.
5.  See the verdict: Verified complete, Incomplete, or Not a jigsaw puzzle, with the confidence for each check.
6.  Open My puzzles to see every past submission with its photo, verdict and date.
Functional requirements
ID
Requirement
Notes
F1
Sign up, sign in and sign out with Supabase Auth email magic link
Pages other than sign-in need a session
F2
Capture a photo with the phone's rear camera
<input type="file" accept="image/*" capture="environment">, so it works on iOS Safari and Android Chrome without camera permission code
F3
Preview the photo with Retake and Submit buttons
Desktop users can pick a file instead
F4
Resize and compress in the browser before upload
Longest edge 1600 px, JPEG quality about 0.85, keeping the upload under about 1 MB
F5
Verify the photo on the server with the OpenAI Decisions API
Two checks: is it a jigsaw puzzle, and is it complete
F6
Store every photo in Supabase Storage and every result in Postgres
Failed attempts are stored too, to help tune thresholds
F7
Show the verdict with confidence for each check
Plain-language messages for each outcome
F8
List the user's past submissions on My puzzles, newest first
Thumbnails through short-lived signed URLs
F9
Handle errors clearly
Covers no network, an oversized file, an API timeout or refusal, and an upload failure, each with a retry
Tech stack and architecture
The app is one Next.js project on Vercel, with Supabase as the backend for everything it can provide. There is no separate server.
Layer
Choice
Why
Framework
Next.js (App Router, TypeScript), with Route Handlers for the API
One codebase for UI and API
Hosting
Vercel
Preview deploy for every pull request
Styling
Tailwind CSS
Fast mobile-first layout
Auth
Supabase Auth with email magic link, through @supabase/ssr
Session cookies work in Server Components and Route Handlers
Database
Supabase Postgres with row-level security
Users can only read their own rows
File storage
Supabase Storage, private bucket puzzle-photos
Photos served through signed URLs
Schema changes
Supabase CLI migrations in supabase/migrations
Schema is reproducible and reviewable
Types
supabase gen types generates TypeScript types from the schema
Typed queries
Verification
OpenAI Decisions API through the openai Node SDK, called only from the server
The API key never reaches the browser
Validation
Zod on API inputs
Rejects bad payloads early
The photo goes to Storage first, and the verify route then sends it to OpenAI as a signed URL. That keeps the request to Vercel small and avoids the 4.5 MB body limit on Vercel functions.
The browser uploads the photo to Storage, then asks the verify route to check it. The route has OpenAI read the photo through a signed URL and saves the verdict to Postgres.
Data model and storage
The MVP needs one table besides Supabase's own auth.users, plus a profiles table that later social features will build on.
profiles: id uuid (primary key, references auth.users), display_name text, created_at timestamptz. A trigger creates a row when a user signs up.
verifications
Column
Type
Notes
id
uuid
Primary key, gen_random_uuid()
user_id
uuid
References auth.users, not null
photo_path
text
Storage object path, {user_id}/{id}.jpg
status
text
pending, verified, incomplete, not_puzzle or error
is_puzzle_prob
real
Probability from the first check
is_complete_prob
real
Probability from the second check
raw_response
jsonb
Full Decisions API response, for debugging and tuning
model
text
For example gpt-6-luna
created_at
timestamptz
Default now()
Row-level security: users can select and insert only rows where user_id = auth.uid(). Only the server, using the service role key, updates verdict columns, so a client cannot mark its own photo as verified.
Storage: a private bucket puzzle-photos. Policies let users upload and read only under their own {user_id}/ folder. Uploads are limited to 5 MB and to image types JPEG, PNG and WebP.
Decisions API integration
The verify route sends one request to POST /v1/decisions with model gpt-6-luna, holding the photo and two predicate questions. Each answer comes back as a probability from 0 to 1. The endpoint accepts an image as a base64 data URL or a public HTTPS URL, but not a file_id, so the route passes a signed Storage URL that expires after 5 minutes. (OpenAI Decisions guide)
const decision = await openai.decisions.create({
  model: "gpt-6-luna",
  input: [{
    role: "user",
    content: [
      { type: "input_text", text: "A user submitted this photo as proof they finished a jigsaw puzzle." },
      { type: "input_image", image_url: signedUrl },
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
Verdict rules, with thresholds read from environment variables so they can be tuned without a deploy:
Condition
Status shown
is_jigsaw_puzzle below 0.8
Not a jigsaw puzzle
Puzzle at 0.8 or above, is_complete below 0.8
Incomplete
Both at 0.8 or above
Verified complete
Any answer of type refusal, or an API error
Error, with a retry option
The OpenAI key lives only in Vercel's server environment variables. Each user is limited to 20 verifications per hour, counted from the verifications table, to cap cost. Input costs $0.10 per million tokens and output tokens are free, so each check costs a tiny fraction of a cent.
Build plan
The build has a 90-minute hackathon budget. Milestone 1 runs alone and must merge first, within about 25 minutes. Milestones 2, 3 and 4 then run in parallel, one agent and one pull request each, all merged by minute 75. The last 15 minutes are for a phone test on the production URL.
1.  Skeleton and sign-in
    ◦ Next.js app with Tailwind, Supabase clients for the browser and server, and middleware that refreshes the session.
    ◦ Magic-link sign-in, sign-out, and a protected home page.
    ◦ profiles table migration with its trigger.
    ◦ Done when a magic link signs you in on a phone at the Vercel URL, and signed-out visitors are sent to sign-in.
2.  Take the photo
    ◦ Capture page with a camera input, preview, Retake and Submit.
    ◦ Browser-side resize to 1600 px JPEG.
    ◦ Done when on iPhone Safari and Android Chrome the rear camera opens, and the preview shows a resized image under 1 MB.
3.  Verify and store
    ◦ verifications table, storage bucket and policies as migrations.
    ◦ Upload to {user_id}/{id}.jpg, then POST /api/verify with the verification id. The route creates a signed URL, calls the Decisions API, applies the verdict rules and saves the result.
    ◦ Rate limit and error handling.
    ◦ Done when a finished puzzle photo returns Verified complete, a photo with a piece missing returns Incomplete, and a random photo returns Not a jigsaw puzzle. Another user cannot read your photos or rows.
4.  Results and history
    ◦ Result screen with the verdict and both confidence scores.
    ◦ My puzzles page listing submissions newest first, with signed thumbnails.
    ◦ Done when every past submission appears with its photo, verdict and date.
Non-goals
• Identifying which puzzle it is, or matching it to a box image or piece count.
• Collections, friends, and lending or renting puzzles.
• Native iOS or Android apps. The MVP is a mobile web app only.
• Fraud resistance beyond the model's judgement, such as detecting a photo of a photo.
Open questions
[ ] Is 0.8 the right pass threshold for both checks? Tune it after testing about 20 real photos.
[ ] Should users be able to delete their photos in the MVP?
[ ] Magic link only, or add Google sign-in?
Instructions for Claude Code
Commit this PRD to the repo as docs/PRD.md, and keep a short CLAUDE.md at the root that points to it.
• Build one milestone per branch and pull request. Milestone 1 merges first. Then 2, 3 and 4 run in parallel: 2 owns `app/capture`, 3 owns `supabase/migrations` and `app/api/verify`, and 4 owns `app/result` and `app/puzzles`. Each sticks to its own files and to the schema in this PRD. Ship the simplest version that works, since time beats polish.
• Keep secrets in .env.local, which is git-ignored. Commit .env.example with these names: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY, VERIFY_PUZZLE_THRESHOLD, VERIFY_COMPLETE_THRESHOLD.
• Never import the service role key or the OpenAI client in client components. Keep them in server-only modules.
• Make every schema change a Supabase migration, and regenerate types afterwards.
• Before opening a pull request, run lint, type checks and the build.
• Add unit tests for the verdict rules, with the Decisions API mocked.
• Check the OpenAI Decisions guide before writing the API call, because the API is new and may change.
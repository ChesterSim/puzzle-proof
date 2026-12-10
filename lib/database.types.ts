// Regenerate with: npx supabase gen types typescript --linked > lib/database.types.ts
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type VerificationStatus = "pending" | "verified" | "incomplete" | "not_puzzle" | "error";

type VerificationRow = {
  id: string;
  user_id: string;
  photo_path: string;
  status: VerificationStatus;
  is_puzzle_prob: number | null;
  is_complete_prob: number | null;
  raw_response: Json | null;
  model: string | null;
  created_at: string;
};

type ProfileRow = { id: string; display_name: string | null; created_at: string };

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: Partial<ProfileRow> & { id: string };
        Update: Partial<ProfileRow>;
        Relationships: [];
      };
      verifications: {
        Row: VerificationRow;
        Insert: Partial<VerificationRow> & { user_id: string; photo_path: string };
        Update: Partial<VerificationRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Verification = VerificationRow;

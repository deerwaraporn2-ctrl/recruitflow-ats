import { supabase } from "@/lib/supabase";

// Temporary browser-console check. Run by importing this module in the dev app.
export async function checkSupabaseConnection() {
  const { data, error } = await supabase
    .from("companies")
    .select("id")
    .limit(1);

  if (error) {
    console.error("Supabase companies query failed:", error);
    return { data, error };
  }

  console.info("Supabase companies query succeeded:", data);
  return { data, error: null };
}

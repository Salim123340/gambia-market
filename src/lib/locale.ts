import { createClient } from "@/lib/supabase/server";

export type SiteLocale = "en" | "ar";

export async function getCurrentLocale(): Promise<SiteLocale> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return "en";

    const { data: profile } = await supabase
      .from("profiles")
      .select("locale")
      .eq("id", user.id)
      .maybeSingle();

    return profile?.locale === "ar" ? "ar" : "en";
  } catch (error) {
    console.error("Unable to determine the current site locale.", error);
    return "en";
  }
}

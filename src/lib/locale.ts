import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { LOCALE_COOKIE_NAME, type SiteLocale } from "@/lib/locale-preference";

export type { SiteLocale } from "@/lib/locale-preference";

export async function getCurrentLocale(): Promise<SiteLocale> {
  try {
    const cookieStore = await cookies();
    const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
    if (cookieLocale === "ar" || cookieLocale === "en") {
      return cookieLocale;
    }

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
    // During prerendering or when cookies() is unavailable, check if we can read cookies via try/catch or fall back gracefully
    try {
      const cookieStore = await cookies();
      const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
      if (cookieLocale === "ar" || cookieLocale === "en") {
        return cookieLocale;
      }
    } catch {}
    return "en";
  }
}

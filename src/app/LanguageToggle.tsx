"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  persistLocalePreference,
  type SiteLocale,
} from "@/lib/locale-preference";

type LanguageToggleProps = {
  locale: SiteLocale;
};

function isAuthSessionMissingError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "AuthSessionMissingError"
  );
}

export default function LanguageToggle({ locale }: LanguageToggleProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function switchLanguage() {
    const nextLocale: SiteLocale = locale === "ar" ? "en" : "ar";
    setPending(true);
    setError("");

    persistLocalePreference(nextLocale);
    document.documentElement.lang = nextLocale;
    document.documentElement.dir =
      nextLocale === "ar" ? "rtl" : "ltr";

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (
        userError &&
        !isAuthSessionMissingError(userError)
      ) {
        throw userError;
      }

      if (user) {
        const { error: updateError } = await supabase
          .from("profiles")
          .update({ locale: nextLocale })
          .eq("id", user.id);

        if (updateError) throw updateError;
      }
    } catch (caught) {
      console.error("Unable to save the language preference.", caught);
      setError("Unable to save language preference.");
    } finally {
      setPending(false);
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      className="language-toggle"
      onClick={switchLanguage}
      disabled={pending}
      aria-label={
        locale === "ar"
          ? "Switch to English"
          : "التبديل إلى العربية"
      }
      title={error || undefined}
    >
      عربي / EN
    </button>
  );
}

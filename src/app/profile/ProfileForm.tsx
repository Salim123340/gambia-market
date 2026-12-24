"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { persistLocalePreference } from "@/lib/locale-preference";

type ProfileFormProps = {
  userId: string;
  initialFullName: string;
  initialLocale: "en" | "ar";
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export default function ProfileForm({
  userId,
  initialFullName,
  initialLocale,
}: ProfileFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialFullName);
  const [locale, setLocale] = useState(initialLocale);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          locale,
        })
        .eq("id", userId);

      if (updateError) throw updateError;
      persistLocalePreference(locale);
      setSuccess("Profile updated.");
      router.refresh();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="listing-form" onSubmit={saveProfile}>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="form-success">
          {success}
        </p>
      )}

      <label>
        <span>Full name</span>
        <input
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          maxLength={100}
          autoComplete="name"
        />
      </label>

      <label>
        <span>Language preference</span>
        <select
          value={locale}
          onChange={(event) =>
            setLocale(event.target.value as "en" | "ar")
          }
        >
          <option value="en">English</option>
          <option value="ar">Arabic</option>
        </select>
      </label>

      <button type="submit" className="submit-button" disabled={saving}>
        {saving ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

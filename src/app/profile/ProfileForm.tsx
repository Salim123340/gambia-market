"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { persistLocalePreference } from "@/lib/locale-preference";
import { UserAvatar, AdminBadge, VerifiedSellerBadge } from "@/components/UserBadgesAndAvatar";

type ProfileFormProps = {
  userId: string;
  initialFullName: string;
  initialLocale: "en" | "ar";
  initialAvatarUrl: string | null;
  role: string | null;
  isVerified: boolean;
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

async function compressAvatarImage(file: File): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return file;
  }

  const source = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error(`Could not read profile picture ${file.name}.`));
      element.src = source;
    });

    const maxDimension = 400;
    const scale = Math.min(
      1,
      maxDimension / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Your browser could not prepare this image.");
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const outputType = "image/jpeg";

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result
            ? resolve(result)
            : reject(new Error(`Could not compress ${file.name}.`)),
        outputType,
        0.78,
      );
    });

    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, {
      type: outputType,
    });
  } finally {
    URL.revokeObjectURL(source);
  }
}


export default function ProfileForm({
  userId,
  initialFullName,
  initialLocale,
  initialAvatarUrl,
  role,
  isVerified,
}: ProfileFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(initialFullName);
  const [locale, setLocale] = useState(initialLocale);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialAvatarUrl);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (JPEG, PNG, or WebP).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image file is too large. Please select an image under 10MB.");
      return;
    }

    setError("");
    try {
      const compressed = await compressAvatarImage(file);
      setSelectedFile(compressed);
      setPreviewUrl(URL.createObjectURL(compressed));
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    let uploadedAvatarPath = avatarUrl;

    try {
      const supabase = createClient();

      if (selectedFile) {
        const fileExt = "jpg";
        const filePath = `${userId}/${crypto.randomUUID()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(filePath, selectedFile, {
            cacheControl: "3600",
            upsert: true,
          });

        if (uploadError) {
          throw new Error(`Failed to upload avatar: ${uploadError.message}`);
        }

        const { data: publicData } = supabase.storage
          .from("avatars")
          .getPublicUrl(filePath);

        uploadedAvatarPath = publicData.publicUrl;
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          locale,
          avatar_url: uploadedAvatarPath,
        })
        .eq("id", userId);

      if (updateError) throw updateError;

      persistLocalePreference(locale);
      setAvatarUrl(uploadedAvatarPath);
      setSelectedFile(null);
      setSuccess("Profile updated successfully!");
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

      {/* Profile Picture Section */}
      <div style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: "8px", flexWrap: "wrap" }}>
        <UserAvatar
          avatarUrl={previewUrl}
          fullName={fullName}
          size={76}
        />
        <div style={{ display: "grid", gap: "8px", flex: 1, minWidth: "220px" }}>
          <label style={{ display: "block" }}>
            <span style={{ fontWeight: 700, fontSize: "0.9rem", color: "var(--foreground)" }}>Profile Picture</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileSelect}
              style={{ display: "none" }}
            />
            <button
              type="button"
              className="secondary-button"
              onClick={() => fileInputRef.current?.click()}
              style={{ marginTop: "6px", fontSize: "0.85rem", padding: "8px 14px" }}
            >
              Choose Profile Photo
            </button>
          </label>
          <p style={{ fontSize: "0.78rem", color: "var(--muted)", margin: 0 }}>
            Automatically compressed in your browser (&lt; 150KB, max 400x400px) for fast mobile loading in The Gambia.
          </p>
        </div>
      </div>

      {/* Trust & Role Badges Status in Profile */}
      <div style={{ background: "var(--surface-soft, #f8fafc)", border: "1px solid var(--surface-border, #e2e8f0)", borderRadius: "10px", padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
        <div>
          <p style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--muted)", margin: 0 }}>
            Your Trust Badges &amp; Status
          </p>
          <p style={{ fontSize: "0.78rem", color: "var(--muted)", margin: "2px 0 0" }}>
            Assigned securely by system administrators.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          {role === "admin" && <AdminBadge size="sm" />}
          {isVerified ? (
            <VerifiedSellerBadge size="sm" />
          ) : (
            <span style={{ fontSize: "0.78rem", color: "var(--muted)", fontWeight: 600, background: "#f1f5f9", padding: "4px 8px", borderRadius: "6px" }}>
              Standard Seller
            </span>
          )}
        </div>
      </div>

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
        {saving ? "Saving..." : "Save profile"}
      </button>
    </form>
  );
}

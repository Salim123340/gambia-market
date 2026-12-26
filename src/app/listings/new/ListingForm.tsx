"use client";

import NextImage from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type ListingCategory = {
  id: string;
  name: string;
};

export type ListingCity = {
  id: string;
  name: string;
};

type ListingFormProps = {
  categories: ListingCategory[];
  cities: ListingCity[];
};


type SelectedMedia = {
  file: File;
  preview: string;
  type: "image" | "video";
};

function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return error instanceof Error ? error.message : "Something went wrong.";
}

async function compressImage(file: File): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return file;
  }

  const source = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error(`Could not read ${file.name}.`));
      element.src = source;
    });

    const maxDimension = 1200;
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
        0.8,
      );
    });

    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, {
      type: outputType,
    });
  } finally {
    URL.revokeObjectURL(source);
  }
}


export default function ListingForm({
  categories,
  cities,
}: ListingFormProps) {
  const router = useRouter();
  const [selectedMedia, setSelectedMedia] = useState<SelectedMedia[]>([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const selectedMediaRef = useRef<SelectedMedia[]>([]);

  useEffect(() => {
    selectedMediaRef.current = selectedMedia;
  }, [selectedMedia]);

  useEffect(() => {
    return () => {
      selectedMediaRef.current.forEach((item) =>
        URL.revokeObjectURL(item.preview),
      );
    };
  }, []);

  async function handleMediaSelection(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const incomingFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError("");

    if (!incomingFiles.length) return;

    try {
      const processedFiles = await Promise.all(
        incomingFiles.map(async (file) => {
          if (file.type.startsWith("image/")) {
            const compressed = await compressImage(file);
            return {
              file: compressed,
              preview: URL.createObjectURL(compressed),
              type: "image" as const,
            };
          } else if (file.type.startsWith("video/")) {
            if (file.size > 20 * 1024 * 1024) {
              throw new Error(`Video ${file.name} exceeds 20MB limit.`);
            }
            return {
              file,
              preview: URL.createObjectURL(file),
              type: "video" as const,
            };
          }
          throw new Error(`${file.name} is not a supported file type.`);
        }),
      );

      setSelectedMedia((current) => {
        const available = Math.max(0, 6 - current.length);
        const additions = processedFiles.slice(0, available);
        return [...current, ...additions];
      });

      if (incomingFiles.length + selectedMedia.length > 6) {
        setError("You can upload up to 6 media files.");
      }
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }

  function removeMedia(index: number) {
    setSelectedMedia((current) => {
      const removed = current[index];
      if (removed) URL.revokeObjectURL(removed.preview);
      return current.filter((_, itemIndex) => itemIndex !== index);
    });
  }


  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setUploadProgress(0);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const uploadedPaths: string[] = [];
    const supabase = createClient();

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Please sign in before posting a listing.");

      const totalFiles = selectedMedia.length;
      for (let i = 0; i < totalFiles; i++) {
        const item = selectedMedia[i];
        const extension = item.file.name.split(".").pop() ?? (item.type === "image" ? "jpg" : "mp4");
        const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
        
        const { error: uploadError } = await supabase.storage
          .from("listing-images")
          .upload(path, item.file, {
            cacheControl: "3600",
            upsert: false,
            contentType: item.file.type,
          });

        if (uploadError) throw uploadError;
        uploadedPaths.push(path);
        setUploadProgress(Math.round(((i + 1) / totalFiles) * 100));
      }

      const mediaUrls = uploadedPaths.map(
        (path) =>
          supabase.storage.from("listing-images").getPublicUrl(path).data
            .publicUrl,
      );
      
      const { error: insertError } = await supabase.from("listings").insert({
        seller_id: user.id,
        title: String(formData.get("title") ?? "").trim(),
        description: String(formData.get("description") ?? "").trim(),
        price_gmd: Number(formData.get("price")),
        category_id: String(formData.get("category") ?? ""),
        city_id: String(formData.get("city") ?? ""),
        condition: String(formData.get("condition") ?? ""),
        images: mediaUrls,
        phone: String(formData.get("phone") ?? "")
          .trim()
          .replace(/\s+/g, ""),
        status: "active",
        commission_pledged: true,
      });

      if (insertError) throw insertError;

      router.push("/");
      router.refresh();
    } catch (caught) {
      if (uploadedPaths.length) {
        await supabase.storage
          .from("listing-images")
          .remove(uploadedPaths);
      }
      setError(getErrorMessage(caught));
      setSubmitting(false);
    }
  }

  return (
    <form className="listing-form" onSubmit={handleSubmit}>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}

      <label>
        <span>Title</span>
        <input name="title" required maxLength={80} />
      </label>

      <label>
        <span>Description</span>
        <textarea name="description" required rows={5} maxLength={1500} />
      </label>

      <div className="form-grid">
        <label>
          <span>Price (GMD)</span>
          <input
            name="price"
            type="number"
            min="0"
            step="0.01"
            required
            inputMode="decimal"
          />
        </label>

        <label>
          <span>Condition</span>
          <select name="condition" required>
            <option value="">Choose condition</option>
            <option value="new">New</option>
            <option value="used">Used</option>
          </select>
        </label>

        <label>
          <span>Category</span>
          <select name="category" required>
            <option value="">Choose category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>City</span>
          <select name="city" required>
            <option value="">Choose city</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label>
        <span>Contact phone</span>
        <input
          name="phone"
          type="tel"
          defaultValue="+220"
          required
          placeholder="+220123456789"
          pattern="\+220[0-9]{9}"
          title="Enter +220 followed by 9 digits"
        />
      </label>

      <fieldset className="image-fieldset">
        <legend>Media (Photos/Videos up to 6)</legend>
        <p>Images are automatically compressed. Videos must be under 20MB.</p>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
          multiple
          onChange={handleMediaSelection}
          disabled={submitting || selectedMedia.length >= 6}
        />

        {submitting && uploadProgress > 0 && (
          <div className="upload-progress-container">
            <div
              className="upload-progress-bar"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        )}

        {selectedMedia.length > 0 && (
          <div className="image-preview-grid">
            {selectedMedia.map((item, index) => (
              <div className="image-preview" key={item.preview}>
                {item.type === "image" ? (
                  <NextImage
                    src={item.preview}
                    alt={`Selected media ${index + 1}`}
                    width={300}
                    height={300}
                    unoptimized
                  />
                ) : (
                  <video
                    src={item.preview}
                    className="w-full h-full object-cover"
                    muted
                  />
                )}
                <button
                  type="button"
                  onClick={() => removeMedia(index)}
                  disabled={submitting}
                  aria-label={`Remove media ${index + 1}`}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </fieldset>

      <label className="pledge-field">
        <input name="commission_pledged" type="checkbox" required />
        <span>
          I pledge to pay the platform commission upon completing the sale via
          this platform and agree to the{" "}
          <Link href="/terms#commission">
            Terms &amp; Conditions and Safety Guidelines
          </Link>
          .
        </span>
      </label>

      <button type="submit" className="submit-button" disabled={submitting}>
        {submitting ? "Posting…" : "Post listing"}
      </button>
    </form>
  );
}

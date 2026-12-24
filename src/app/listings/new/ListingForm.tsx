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

type SelectedImage = {
  file: File;
  preview: string;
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
    throw new Error(`${file.name} is not a supported image type.`);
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

    const maxDimension = 1600;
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
    const outputType = file.type === "image/png" ? "image/webp" : file.type;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result
            ? resolve(result)
            : reject(new Error(`Could not compress ${file.name}.`)),
        outputType,
        0.82,
      );
    });

    const extension = outputType === "image/webp" ? "webp" : "jpg";
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.${extension}`, {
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
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const selectedImagesRef = useRef<SelectedImage[]>([]);

  useEffect(() => {
    selectedImagesRef.current = selectedImages;
  }, [selectedImages]);

  useEffect(() => {
    return () => {
      selectedImagesRef.current.forEach((image) =>
        URL.revokeObjectURL(image.preview),
      );
    };
  }, []);

  async function handleImageSelection(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const incomingFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError("");

    if (!incomingFiles.length) return;

    try {
      const compressed = await Promise.all(incomingFiles.map(compressImage));
      setSelectedImages((current) => {
        const available = Math.max(0, 6 - current.length);
        const additions = compressed.slice(0, available).map((file) => ({
          file,
          preview: URL.createObjectURL(file),
        }));
        return [...current, ...additions];
      });

      if (incomingFiles.length + selectedImages.length > 6) {
        setError("You can upload up to 6 images.");
      }
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }

  function removeImage(index: number) {
    setSelectedImages((current) => {
      const removed = current[index];
      if (removed) URL.revokeObjectURL(removed.preview);
      return current.filter((_, itemIndex) => itemIndex !== index);
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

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

      for (const image of selectedImages) {
        const extension = image.file.name.split(".").pop() ?? "jpg";
        const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("listing-images")
          .upload(path, image.file, {
            cacheControl: "3600",
            upsert: false,
            contentType: image.file.type,
          });

        if (uploadError) throw uploadError;
        uploadedPaths.push(path);
      }

      const imageUrls = uploadedPaths.map(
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
        images: imageUrls,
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
        const { error: cleanupError } = await supabase.storage
          .from("listing-images")
          .remove(uploadedPaths);
        if (cleanupError) {
          setError(
            `${getErrorMessage(caught)} Uploaded images could not be removed.`,
          );
          setSubmitting(false);
          return;
        }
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
        <legend>Photos (up to 6)</legend>
        <p>Images are compressed in your browser before upload.</p>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handleImageSelection}
          disabled={submitting || selectedImages.length >= 6}
        />
        {selectedImages.length > 0 && (
          <div className="image-preview-grid">
            {selectedImages.map((image, index) => (
              <div className="image-preview" key={image.preview}>
                <NextImage
                  src={image.preview}
                  alt={`Selected photo ${index + 1}`}
                  width={300}
                  height={300}
                  unoptimized
                />
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  disabled={submitting}
                  aria-label={`Remove photo ${index + 1}`}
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

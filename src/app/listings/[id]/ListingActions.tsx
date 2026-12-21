"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type ListingActionsProps = {
  listingId: string;
  title: string;
  phone: string;
  isOwner: boolean;
  status: "active" | "sold";
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export default function ListingActions({
  listingId,
  title,
  phone,
  isOwner,
  status,
}: ListingActionsProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const whatsappNumber = phone.replace(/\D/g, "");
  const whatsappUrl = `https://wa.me/${whatsappNumber}`;

  function addListingUrl(event: React.MouseEvent<HTMLAnchorElement>) {
    const message = `Hello, I'm interested in "${title}". Is it still available? ${window.location.href}`;
    event.currentTarget.href = `${whatsappUrl}?text=${encodeURIComponent(message)}`;
  }

  async function markSold() {
    setPending(true);
    setError("");

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("listings")
        .update({ status: "sold" })
        .eq("id", listingId);

      if (updateError) throw updateError;
      router.refresh();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  async function deleteListing() {
    if (!window.confirm("Delete this listing permanently?")) return;

    setPending(true);
    setError("");

    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from("listings")
        .delete()
        .eq("id", listingId);

      if (deleteError) throw deleteError;
      router.push("/");
      router.refresh();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="listing-actions">
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}

      <a
        className="whatsapp-button"
        href={whatsappUrl}
        target="_blank"
        rel="noreferrer"
        onClick={addListingUrl}
      >
        WhatsApp Seller
      </a>
      <a className="call-button" href={`tel:${phone}`}>
        Call Seller
      </a>

      {isOwner && (
        <div className="owner-controls">
          <p>Listing owner controls</p>
          <button
            type="button"
            onClick={markSold}
            disabled={pending || status === "sold"}
          >
            {status === "sold" ? "Marked Sold" : "Mark as Sold"}
          </button>
          <button
            type="button"
            className="danger-button"
            onClick={deleteListing}
            disabled={pending}
          >
            Delete listing
          </button>
        </div>
      )}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

type ListingActionsProps = {
  listingId: string;
  title: string;
  priceFormatted: string;
  cityName: string;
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
  priceFormatted,
  cityName,
  phone,
  isOwner,
  status,
}: ListingActionsProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  const whatsappNumber = phone.replace(/\D/g, "");
  const whatsappUrl = `https://wa.me/${whatsappNumber}`;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShareMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);
  async function handleShareAd() {
    const shareUrl = window.location.href;
    const shareText = `Check out this listing on Gambia Market: ${title} - ${priceFormatted} (${cityName})`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${title} - ${priceFormatted}`,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error("Share failed:", err);
        } else {
          return;
        }
      }
    }

    setShareMenuOpen((prev) => !prev);
    setCopyStatus("");
  }

  function handleShareWhatsApp() {
    const shareUrl = window.location.href;
    const waText = `Check out this listing on Gambia Market: ${title} - ${priceFormatted} ${shareUrl}`;
    const waShareUrl = `https://wa.me/?text=${encodeURIComponent(waText)}`;
    window.open(waShareUrl, "_blank", "noopener,noreferrer");
    setShareMenuOpen(false);
  }

  async function handleCopyLink() {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyStatus("Link Copied!");
      setTimeout(() => {
        setCopyStatus("");
        setShareMenuOpen(false);
      }, 1500);
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = shareUrl;
      textArea.style.position = "fixed";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand("copy");
        setCopyStatus("Link Copied!");
        setTimeout(() => {
          setCopyStatus("");
          setShareMenuOpen(false);
        }, 1500);
      } catch {
        setCopyStatus("Failed to copy");
      }
      document.body.removeChild(textArea);
    }
  }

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
      {/* Secondary Share Ad Button & Popover */}
      <div className="share-ad-container" ref={menuRef} style={{ position: "relative" }}>
        <button
          type="button"
          className="share-ad-button"
          onClick={handleShareAd}
          aria-expanded={shareMenuOpen}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ marginRight: "8px", flexShrink: 0 }}
          >
            <circle cx="18" cy="5" r="3"></circle>
            <circle cx="6" cy="12" r="3"></circle>
            <circle cx="18" cy="19" r="3"></circle>
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
          </svg>
          Share Ad
        </button>

        {shareMenuOpen && (
          <div className="share-popover-menu">
            <div className="share-popover-header">
              <span>Share this listing</span>
              <button
                type="button"
                className="share-popover-close"
                onClick={() => setShareMenuOpen(false)}
                aria-label="Close menu"
              >
                &times;
              </button>
            </div>
            <div className="share-popover-actions">
              <button
                type="button"
                className="share-option-btn whatsapp-share-option"
                onClick={handleShareWhatsApp}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  style={{ marginRight: "8px", flexShrink: 0 }}
                >
                  <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-5.46-4.45-9.91-9.91-9.91zm0 18.06c-1.45 0-2.87-.39-4.11-1.13l-.3-.18-3.11.82.83-3.03-.2-.31c-.81-1.28-1.24-2.78-1.24-4.32 0-4.49 3.65-8.14 8.14-8.14 4.49 0 8.14 3.65 8.14 8.14 0 4.49-3.65 8.14-8.14 8.14zm4.46-6.09c-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.01-.37-1.93-1.19-.71-.63-1.19-1.41-1.33-1.65-.14-.24-.01-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.47-.4-.41-.54-.42l-.46-.01c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.34.98 2.5c.12.16 1.69 2.58 4.09 3.62.57.25 1.01.4 1.35.51.57.18 1.09.15 1.5-.09.46-.28 1.42-.58 1.62-1.14.2-.56.2-.1.14-.22-.06-.12-.22-.18-.46-.3z" />
                </svg>
                Share to WhatsApp Groups
              </button>
              <button
                type="button"
                className="share-option-btn copy-link-option"
                onClick={handleCopyLink}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ marginRight: "8px", flexShrink: 0 }}
                >
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                {copyStatus || "Copy Ad Link"}
              </button>
            </div>
          </div>
        )}
      </div>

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

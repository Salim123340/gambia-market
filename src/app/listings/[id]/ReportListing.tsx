"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type ReportListingProps = {
  listingId: string;
  currentUserId: string | null;
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export default function ReportListing({
  listingId,
  currentUserId,
}: ReportListingProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submitReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUserId) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const supabase = createClient();
      const { error: insertError } = await supabase
        .from("listing_reports")
        .insert({
          listing_id: listingId,
          reporter_id: currentUserId,
          reason: String(formData.get("reason") ?? ""),
          details: String(formData.get("details") ?? "").trim(),
        });

      if (insertError) throw insertError;

      form.reset();
      setSuccess("Report submitted for admin review.");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  }

  if (!currentUserId) {
    return (
      <Link
        className="report-link"
        href={`/login?next=/listings/${listingId}`}
      >
        Report Ad
      </Link>
    );
  }

  return (
    <div className="report-listing">
      <button
        type="button"
        className="report-link"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        Report Ad
      </button>

      {open && (
        <form className="report-form" onSubmit={submitReport}>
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
            <span>Reason</span>
            <select name="reason" required>
              <option value="">Choose a reason</option>
              <option value="spam">Spam</option>
              <option value="fraud">Fraud or scam</option>
              <option value="misleading">Misleading information</option>
              <option value="prohibited">Prohibited item</option>
              <option value="other">Other</option>
            </select>
          </label>

          <label>
            <span>Details</span>
            <textarea
              name="details"
              required
              minLength={1}
              maxLength={1500}
              rows={4}
              placeholder="Tell us what looks suspicious."
            />
          </label>

          <button type="submit" disabled={submitting}>
            {submitting ? "Submitting…" : "Submit report"}
          </button>
        </form>
      )}
    </div>
  );
}

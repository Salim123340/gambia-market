"use client";

import { useState } from "react";

const SUPPORT_EMAIL = "support@gambiamarket.com";

export default function ContactActions() {
  const [copyStatus, setCopyStatus] = useState<
    "idle" | "copied" | "error"
  >("idle");

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
  }

  return (
    <div className="contact-actions">
      <a className="contact-email-link" href={`mailto:${SUPPORT_EMAIL}`}>
        إرسال بريد إلكتروني
      </a>
      <button type="button" onClick={copyEmail}>
        نسخ البريد الإلكتروني
      </button>
      <p className="contact-copy-status" role="status" aria-live="polite">
        {copyStatus === "copied"
          ? "تم نسخ البريد الإلكتروني."
          : copyStatus === "error"
            ? "تعذر النسخ تلقائياً. يرجى نسخ البريد يدويًا."
            : ""}
      </p>
    </div>
  );
}

"use client";

import { useState } from "react";
import type { SiteLocale } from "@/lib/locale";

const SUPPORT_EMAIL = "support@gambiamarket.com";

type ContactActionsProps = {
  locale: SiteLocale;
};

export default function ContactActions({ locale }: ContactActionsProps) {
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
        {locale === "ar" ? "إرسال بريد إلكتروني" : "Send an email"}
      </a>
      <button type="button" onClick={copyEmail}>
        {locale === "ar" ? "نسخ البريد الإلكتروني" : "Copy email address"}
      </button>
      <p className="contact-copy-status" role="status" aria-live="polite">
        {copyStatus === "copied"
          ? locale === "ar"
            ? "تم نسخ البريد الإلكتروني."
            : "Email address copied."
          : copyStatus === "error"
            ? locale === "ar"
              ? "تعذر النسخ تلقائياً. يرجى نسخ البريد يدويًا."
              : "Automatic copy failed. Please copy the email address manually."
            : ""}
      </p>
    </div>
  );
}

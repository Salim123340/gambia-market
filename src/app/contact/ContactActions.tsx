"use client";

import { useState } from "react";
import type { SiteLocale } from "@/lib/locale";
import { translate } from "@/lib/translations";

const SUPPORT_EMAIL = "gambiamarket.gm@gmail.com";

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
        {translate(locale, "Send an email")}
      </a>
      <button type="button" onClick={copyEmail}>
        {translate(locale, "Copy email address")}
      </button>
      <p className="contact-copy-status" role="status" aria-live="polite">
        {copyStatus === "copied"
          ? translate(locale, "Email address copied.")
          : copyStatus === "error"
            ? translate(
                locale,
                "Automatic copy failed. Please copy the email address manually.",
              )
            : ""}
      </p>
    </div>
  );
}

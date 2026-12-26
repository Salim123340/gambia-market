import type { Metadata } from "next";
import Link from "next/link";

import { Suspense } from "react";
import { getCurrentLocale } from "@/lib/locale";
import { translate } from "@/lib/translations";
import ContactActions from "./ContactActions";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getCurrentLocale();

  return {
    title: translate(locale, "Contact Us | Gambia Market"),
    description: translate(
      locale,
      "Contact the Gambia Market support team.",
    ),
  };
}

async function ContactContent() {
  const locale = await getCurrentLocale();
  const isArabic = locale === "ar";

  return (
    <main className="contact-page" dir={isArabic ? "rtl" : "ltr"} lang={locale}>
      <section className="contact-shell">
        <header className="contact-heading">
          <p className="eyebrow">
            {translate(locale, "We are here to help")}
          </p>
          <h1>{translate(locale, "Contact Us")}</h1>
          <p>
            {translate(
              locale,
              "Contact the Gambia Market support team for general questions, feedback, and account or usage help.",
            )}
          </p>
        </header>

        <section className="contact-card" aria-labelledby="email-heading">
          <p className="contact-card-label">
            {translate(locale, "Official support email")}
          </p>
          <h2 id="email-heading">gambiamarket.gm@gmail.com</h2>
          <p>
            {translate(
              locale,
              "Use this email to contact our support team for questions about the website and our service.",
            )}
          </p>
          <ContactActions locale={locale} />
        </section>

        <aside className="contact-report-note" aria-labelledby="report-heading">
          <h2 id="report-heading">
            {translate(locale, "Have a report about a listing?")}
          </h2>
          <p>
            {translate(
              locale,
              "To report a listing, open the listing and use the “Report Ad” button on its page. This sends your report directly to the site's review system.",
            )}
          </p>
          <Link className="contact-report-link" href="/">
            {translate(
              locale,
              "Browse listings to find the report button",
            )}
          </Link>
        </aside>
      </section>
    </main>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<main className="contact-page" />}>
      <ContactContent />
    </Suspense>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentLocale } from "@/lib/locale";
import ContactActions from "./ContactActions";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getCurrentLocale();

  return {
    title:
      locale === "ar"
        ? "تواصل معنا | Gambia Market"
        : "Contact Us | Gambia Market",
    description:
      locale === "ar"
        ? "تواصل مع فريق دعم Gambia Market."
        : "Contact the Gambia Market support team.",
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
            {isArabic ? "نحن هنا لمساعدتك" : "We are here to help"}
          </p>
          <h1>{isArabic ? "تواصل معنا" : "Contact Us"}</h1>
          <p>
            {isArabic
              ? "تواصل مع فريق دعم Gambia Market للمساعدة في الاستفسارات العامة والملاحظات ومشاكل الاستخدام."
              : "Contact the Gambia Market support team for general questions, feedback, and account or usage help."}
          </p>
        </header>

        <section className="contact-card" aria-labelledby="email-heading">
          <p className="contact-card-label">
            {isArabic
              ? "البريد الإلكتروني الرسمي للدعم"
              : "Official support email"}
          </p>
          <h2 id="email-heading">support@gambiamarket.com</h2>
          <p>
            {isArabic
              ? "استخدم هذا البريد للتواصل مع فريق الدعم. يمكننا مساعدتك في الاستفسارات المتعلقة بالموقع والخدمة."
              : "Use this email to contact our support team for questions about the website and our service."}
          </p>
          <ContactActions locale={locale} />
        </section>

        <aside className="contact-report-note" aria-labelledby="report-heading">
          <h2 id="report-heading">
            {isArabic
              ? "هل لديك بلاغ عن إعلان مخالف؟"
              : "Have a report about a listing?"}
          </h2>
          <p>
            {isArabic
              ? "للبلاغ عن إعلان مخالف، افتح الإعلان المطلوب واستخدم زر «Report Ad» داخل صفحة الإعلان. هذا يرسل البلاغ مباشرة إلى نظام المراجعة في الموقع."
              : "To report a listing, open the listing and use the “Report Ad” button on its page. This sends your report directly to the site's review system."}
          </p>
          <Link className="contact-report-link" href="/">
            {isArabic
              ? "تصفح الإعلانات للوصول إلى زر البلاغ"
              : "Browse listings to find the report button"}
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

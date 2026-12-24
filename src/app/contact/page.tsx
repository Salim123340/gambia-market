import type { Metadata } from "next";
import Link from "next/link";
import ContactActions from "./ContactActions";

export const metadata: Metadata = {
  title: "تواصل معنا | Gambia Market",
  description: "تواصل مع فريق دعم Gambia Market.",
};

export default function ContactPage() {
  return (
    <main className="contact-page" dir="rtl">
      <section className="contact-shell">
        <header className="contact-heading">
          <p className="eyebrow">نحن هنا لمساعدتك</p>
          <h1>تواصل معنا</h1>
          <p>
            تواصل مع فريق دعم Gambia Market للمساعدة في الاستفسارات العامة
            والملاحظات ومشاكل الاستخدام.
          </p>
        </header>

        <section className="contact-card" aria-labelledby="email-heading">
          <p className="contact-card-label">البريد الإلكتروني الرسمي للدعم</p>
          <h2 id="email-heading">support@gambiamarket.com</h2>
          <p>
            استخدم هذا البريد للتواصل مع فريق الدعم. يمكننا مساعدتك في
            الاستفسارات المتعلقة بالموقع والخدمة.
          </p>
          <ContactActions />
        </section>

        <aside className="contact-report-note" aria-labelledby="report-heading">
          <h2 id="report-heading">هل لديك بلاغ عن إعلان مخالف؟</h2>
          <p>
            للبلاغ عن إعلان مخالف، افتح الإعلان المطلوب واستخدم زر «Report Ad»
            داخل صفحة الإعلان. هذا يرسل البلاغ مباشرة إلى نظام المراجعة في
            الموقع.
          </p>
          <Link className="contact-report-link" href="/">
            تصفح الإعلانات للوصول إلى زر البلاغ
          </Link>
        </aside>
      </section>
    </main>
  );
}

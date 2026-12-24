import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";
import { getCurrentLocale } from "@/lib/locale";
import UiTranslator from "./UiTranslator";

export const metadata: Metadata = {
  title: "Gambia Market",
  description: "A marketplace for buyers and sellers in The Gambia",
};

async function SiteHeader() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;

  if (user) {
    const { data: role } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    isAdmin = role?.role === "admin";
  }

  return (
    <header className="site-header">
      <Link href="/" className="brand">
        Gambia Market
      </Link>
      <nav className="site-nav" aria-label="Primary navigation">
        <Link href="/">Home</Link>
        <Link href="/listings/new">Post Ad</Link>
        <Link href="/commission">Commission</Link>
        <Link href={user ? "/profile" : "/login"}>
          {user ? "My Profile" : "Login"}
        </Link>
        {isAdmin && <Link href="/admin">Admin</Link>}
      </nav>
    </header>
  );
}

async function SiteFooter() {
  await connection();
  const locale = await getCurrentLocale();

  return (
    <footer className="site-footer" dir={locale === "ar" ? "rtl" : "ltr"}>
      <strong>Buyer safety</strong>
      <p>
        In The Gambia, inspect items in person before sending money via Wave or
        QMoney. Never pay for an item you have not verified.{" "}
        <Link href="/terms">
          Read our Terms &amp; Conditions and Safety Guidelines.
        </Link>{" "}
        <Link href="/contact">
          {locale === "ar" ? "تواصل معنا" : "Contact Us"}
        </Link>
      </p>
    </footer>
  );
}

async function LanguageTranslator() {
  await connection();
  const locale = await getCurrentLocale();
  return <UiTranslator locale={locale} />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <LanguageTranslator />
        </Suspense>
        <Suspense
          fallback={
            <header className="site-header">
              <Link href="/" className="brand">
                Gambia Market
              </Link>
              <nav className="site-nav" aria-label="Primary navigation">
                <Link href="/">Home</Link>
                <Link href="/listings/new">Post Ad</Link>
                <Link href="/commission">Commission</Link>
                <Link href="/login">Login</Link>
              </nav>
            </header>
          }
        >
          <SiteHeader />
        </Suspense>
        <div className="site-content">{children}</div>

        <Suspense
          fallback={
            <footer className="site-footer">
              <strong>Buyer safety</strong>
              <p>
                In The Gambia, inspect items in person before sending money via
                Wave or QMoney. Never pay for an item you have not verified.{" "}
                <Link href="/terms">
                  Read our Terms &amp; Conditions and Safety Guidelines.
                </Link>{" "}
                <Link href="/contact">Contact Us</Link>
              </p>
            </footer>
          }
        >
          <SiteFooter />
        </Suspense>
      </body>
    </html>
  );
}

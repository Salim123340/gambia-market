import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";
import { getCurrentLocale } from "@/lib/locale";
import { translate } from "@/lib/translations";
import UiTranslator from "./UiTranslator";
import LanguageToggle from "./LanguageToggle";
import { UserAvatar, AdminBadge, VerifiedSellerBadge, UserIdentity } from "@/components/UserBadgesAndAvatar";

export const metadata: Metadata = {
  title: "Gambia Market",
  description: "A marketplace for buyers and sellers in The Gambia",
};

async function SiteHeader() {
  await connection();
  const locale = await getCurrentLocale();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;
  let userProfile: { full_name?: string | null; avatar_url?: string | null; role?: string | null; is_verified?: boolean } | null = null;

  if (user) {
    const [{ data: roleData }, { data: profile }] = await Promise.all([
      supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("full_name,avatar_url,role,is_verified")
        .eq("id", user.id)
        .maybeSingle(),
    ]);
    isAdmin = roleData?.role === "admin" || profile?.role === "admin";
    userProfile = profile;
  }

  const isArabic = locale === "ar";

  return (
    <header className="site-header" dir={isArabic ? "rtl" : "ltr"}>
      <Link href="/" className="brand-logo" aria-label={translate(locale, "Gambia Market")}>
        <div className="brand-icon-wrap">
          <img src="/icon.svg" alt="" className="brand-icon" width="38" height="38" />
        </div>
        <span className="brand-text-en">GAMBIA MARKET</span>
      </Link>
      <nav className="site-nav" aria-label={translate(locale, "Primary navigation")}>
        <Link href="/">{translate(locale, "Home")}</Link>
        <Link href="/listings/new">{translate(locale, "Post Ad")}</Link>
        <Link href="/commission">{translate(locale, "Commission")}</Link>
        <Link href={user ? "/profile" : "/login"}>
          {user && userProfile ? (
            <UserIdentity
              fullName={userProfile.full_name}
              avatarUrl={userProfile.avatar_url}
              role={userProfile.role}
              isVerified={userProfile.is_verified}
              size={28}
              badgeSize="sm"
              nameSize="0.85rem"
            />
          ) : user ? (
            translate(locale, "My Profile")
          ) : (
            translate(locale, "Login")
          )}
        </Link>
        {isAdmin && <Link href="/admin">{translate(locale, "Admin")}</Link>}
        <LanguageToggle locale={locale} />
      </nav>
    </header>
  );
}

async function SiteFooter() {
  await connection();
  const locale = await getCurrentLocale();
  const isArabic = locale === "ar";

  return (
    <footer className="site-footer" dir={isArabic ? "rtl" : "ltr"}>
      <div className="footer-brand-container">
        <Link href="/" className="footer-brand" aria-label={translate(locale, "Gambia Market")}>
          <div className="footer-brand-row">
            <img src="/icon.svg" alt="" className="footer-brand-icon" width="44" height="44" />
            <div className="footer-brand-titles">
              <span className="footer-brand-ar">سوق غامبيا</span>
              <span className="footer-brand-en">GAMBIA MARKET</span>
            </div>
          </div>
        </Link>
      </div>
      <div className="footer-content">
        <strong>{translate(locale, "Buyer safety")}</strong>
        <p>
          {translate(
            locale,
            "In The Gambia, inspect items in person before sending money via Wave or QMoney. Never pay for an item you have not verified.",
          )}{" "}
          <Link href="/terms">
            {translate(
              locale,
              "Read our Terms & Conditions and Safety Guidelines.",
            )}
          </Link>{" "}
          <Link href="/contact">{translate(locale, "Contact Us")}</Link>
        </p>
      </div>
      <div className="footer-copyright" dir="ltr">
        {translate(locale, "© {year} Gambia Market. All rights reserved.").replace("{year}", String(new Date().getFullYear()))}
      </div>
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
                <LanguageToggle locale="en" />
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
              <div className="footer-copyright" dir="ltr">
                {translate("en", "© {year} Gambia Market. All rights reserved.").replace("{year}", "2026")}
              </div>
            </footer>
          }
        >
          <SiteFooter />
        </Suspense>
      </body>
    </html>
  );
}

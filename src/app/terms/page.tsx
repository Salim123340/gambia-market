import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms & Conditions and Safety Guidelines | Gambia Market",
  description:
    "Terms, commission agreement, prohibited items, and safe trading rules for Gambia Market.",
};

export default function TermsPage() {
  return (
    <main className="terms-page">
      <article className="terms-content">
        <header className="terms-header">
          <p className="eyebrow">Terms &amp; Conditions</p>
          <h1>Terms &amp; Conditions and Safety Guidelines</h1>
          <p>
            These terms apply when you use Gambia Market to advertise or
            arrange the sale of items in The Gambia.
          </p>
        </header>

        <nav className="terms-nav" aria-label="Terms sections">
          <a href="#platform-role">Platform role</a>
          <a href="#safe-trading">Safe trading</a>
          <a href="#prohibited-items">Prohibited items</a>
          <a href="#commission">Commission</a>
          <a href="#moderation">Account moderation</a>
        </nav>

        <section id="platform-role" className="terms-section">
          <h2>1. Platform Role &amp; Disclaimer</h2>
          <p>
            Gambia Market is a venue that connects buyers and sellers. We do not
            buy, sell, own, inspect, deliver, or guarantee any listed item.
          </p>
          <p>
            Listings, descriptions, prices, photos, and seller claims are
            supplied by users. The platform does not verify every listing or
            guarantee an item&apos;s condition, authenticity, legality,
            ownership, or availability.
          </p>
          <p>
            Buyers and sellers are responsible for checking an item and
            agreeing to the transaction terms before completing a sale.
          </p>
        </section>

        <section id="safe-trading" className="terms-section">
          <h2>2. Safe Trading Rules</h2>
          <ul>
            <li>
              Meet in a public place and inspect the item in person before
              sending money.
            </li>
            <li>
              Check the item&apos;s condition, working status, identity, and
              documents where relevant.
            </li>
            <li>
              Do not send money through Wave, QMoney, or a bank transfer until
              you have verified the item and trust the seller.
            </li>
            <li>
              Never share passwords, PINs, OTPs, or full account credentials.
            </li>
            <li>
              Be cautious of pressure to pay quickly, requests to move
              conversations off-platform, or offers that appear unrealistic.
            </li>
            <li>
              Keep records of messages, receipts, and agreed terms. Report
              suspicious listings or behavior through the platform.
            </li>
          </ul>
        </section>

        <section id="prohibited-items" className="terms-section">
          <h2>3. Prohibited Items</h2>
          <p>
            You may not advertise or arrange the sale of any item that is
            illegal in The Gambia or that violates these terms. This includes:
          </p>
          <ul>
            <li>Illegal drugs, controlled substances, or prohibited chemicals.</li>
            <li>
              Weapons, ammunition, explosives, or other dangerous devices.
            </li>
            <li>
              Counterfeit goods or items that impersonate a brand or document.
            </li>
            <li>Stolen property or goods obtained through fraud.</li>
            <li>
              Items that infringe another person&apos;s intellectual property
              rights.
            </li>
          </ul>
          <p>
            A listing may also be removed when it is misleading, fraudulent,
            unsafe, or otherwise unlawful.
          </p>
        </section>

        <section id="commission" className="terms-section">
          <h2>4. Commission Agreement</h2>
          <p>
            By posting a listing and accepting the seller pledge, you agree to
            pay the platform commission upon completing a sale made through
            Gambia Market.
          </p>
          <p>
            The applicable commission rate and payment instructions are shown
            on the commission page. Sellers must provide accurate sale details
            and proof of payment when requested.
          </p>
          <Link className="terms-inline-link" href="/commission">
            View commission details
          </Link>
        </section>

        <section id="moderation" className="terms-section">
          <h2>5. Account Moderation Rights</h2>
          <p>
            Gambia Market may review listings, messages, reports, and account
            activity to protect users and enforce these terms.
          </p>
          <p>
            We may remove or hide listings, restrict features, warn users,
            suspend or permanently close accounts, and preserve relevant
            records when we believe a user has violated the law or these terms.
            We may take these actions without prior notice where safety,
            fraud prevention, or legal compliance requires it.
          </p>
          <p>
            Users are responsible for keeping their account and listings
            accurate and compliant. Moderation decisions may be reviewed where
            appropriate, but the platform may act promptly to reduce risk.
          </p>
        </section>

        <p className="terms-note">
          If you do not agree to these terms, do not use Gambia Market to post
          listings or arrange a sale.
        </p>
      </article>
    </main>
  );
}

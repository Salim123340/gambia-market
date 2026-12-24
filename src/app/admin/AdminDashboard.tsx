"use client";

import Image from "next/image";
import {
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export type CommissionReceipt = {
  id: string;
  seller_id: string;
  listing_reference: string;
  amount_gmd: number;
  payment_method: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  reviewed_at: string | null;
  receipt_url: string;
  seller_name: string;
};

export type ModerationListing = {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  price_gmd: number;
  status: "active" | "sold";
  is_hidden: boolean;
  created_at: string;
  category_name: string;
  city_name: string;
  seller_name: string;
};

export type ListingReport = {
  id: string;
  listing_id: string;
  reporter_id: string;
  reason: string;
  details: string;
  status: "pending" | "reviewed" | "resolved";
  admin_notes: string | null;
  created_at: string;
  listing_title: string;
  reporter_name: string;
};

type AdminDashboardProps = {
  receipts: CommissionReceipt[];
  listings: ModerationListing[];
  reports: ListingReport[];
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function formatGmd(amount: number) {
  return `GMD ${amount.toLocaleString("en-GM", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(dateString: string) {
  return new Intl.DateTimeFormat("en-GM", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(dateString));
}

function subscribeToLocale(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
  return () => observer.disconnect();
}

function getLocaleSnapshot() {
  return document.documentElement.lang === "ar" ? "ar" : "en";
}

function getServerLocaleSnapshot() {
  return "en";
}

export default function AdminDashboard({
  receipts,
  listings,
  reports,
}: AdminDashboardProps) {
  const router = useRouter();
  const [tab, setTab] = useState<
    "receipts" | "listings" | "reports"
  >("receipts");
  const [search, setSearch] = useState("");
  const [listingFilter, setListingFilter] = useState("all");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pendingId, setPendingId] = useState("");
  const [visibilityOverrides, setVisibilityOverrides] = useState<
    Record<string, boolean>
  >({});
  const locale = useSyncExternalStore(
    subscribeToLocale,
    getLocaleSnapshot,
    getServerLocaleSnapshot,
  );

  const moderationListings = useMemo(
    () =>
      listings.map((listing) =>
        visibilityOverrides[listing.id] === undefined
          ? listing
          : {
              ...listing,
              is_hidden: visibilityOverrides[listing.id],
            },
      ),
    [listings, visibilityOverrides],
  );

  const visibleListings = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return moderationListings.filter((listing) => {
      const matchesKeyword =
        !keyword ||
        listing.title.toLowerCase().includes(keyword) ||
        listing.description.toLowerCase().includes(keyword) ||
        listing.seller_name.toLowerCase().includes(keyword);
      const matchesFilter =
        listingFilter === "all" ||
        (listingFilter === "hidden" && listing.is_hidden) ||
        (listingFilter === "visible" && !listing.is_hidden) ||
        (listingFilter === "sold" && listing.status === "sold");

      return matchesKeyword && matchesFilter;
    });
  }, [listingFilter, moderationListings, search]);

  async function reviewReceipt(
    receiptId: string,
    decision: "approved" | "rejected",
  ) {
    setPendingId(receiptId);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();
      const { error: reviewError } = await supabase.rpc(
        "admin_review_commission_receipt",
        { receipt_id: receiptId, decision },
      );

      if (reviewError) throw reviewError;
      setSuccess(
        decision === "approved"
          ? "Receipt approved and seller verified."
          : "Receipt rejected.",
      );
      router.refresh();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPendingId("");
    }
  }

 async function toggleListingVisibility(
    listingId: string,
    nextHiddenState: boolean,
  ) {
    setPendingId(listingId);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();
      const { data: actualIsHidden, error: updateError } = await supabase.rpc(
        "admin_toggle_listing_visibility",
        {
          target_listing_id: listingId,
          new_is_hidden: nextHiddenState,
        },
      );

      if (updateError) throw updateError;
      if (typeof actualIsHidden !== "boolean") {
        throw new Error("Unable to update listing visibility.");
      }

      setVisibilityOverrides((current) => ({
        ...current,
        [listingId]: actualIsHidden,
      }));

      setSuccess(
        actualIsHidden
          ? locale === "ar"
            ? "تم إخفاء الإعلان."
            : "Listing hidden."
          : locale === "ar"
            ? "تمت استعادة الإعلان."
            : "Listing restored.",
      );
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPendingId("");
    }
   }

  async function deleteListing(listingId: string) {
    if (!window.confirm("Delete this listing permanently?")) return;

    setPendingId(listingId);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from("listings")
        .delete()
        .eq("id", listingId);

      if (deleteError) throw deleteError;
      setSuccess("Listing deleted.");
      router.refresh();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPendingId("");
    }
  }

  async function updateReport(
    reportId: string,
    status: "reviewed" | "resolved",
  ) {
    setPendingId(reportId);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("listing_reports")
        .update({ status })
        .eq("id", reportId);

      if (updateError) throw updateError;
      setSuccess("Report status updated.");
      router.refresh();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPendingId("");
    }
  }

  return (
    <main className="admin-page">
      <section className="admin-heading">
        <p className="eyebrow">Administration</p>
        <h1>Admin Dashboard</h1>
        <p>Review seller payments, moderate listings, and handle user reports.</p>
      </section>

      <nav className="admin-tabs" aria-label="Admin dashboard tabs">
        <button
          type="button"
          className={tab === "receipts" ? "active" : ""}
          onClick={() => setTab("receipts")}
        >
          Commission Receipts
        </button>
        <button
          type="button"
          className={tab === "listings" ? "active" : ""}
          onClick={() => setTab("listings")}
        >
          Listings Moderation
        </button>
        <button
          type="button"
          className={tab === "reports" ? "active" : ""}
          onClick={() => setTab("reports")}
        >
          Reports
        </button>
      </nav>

      {error && (
        <p role="alert" className="form-error admin-message">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="form-success admin-message">
          {success}
        </p>
      )}

      {tab === "receipts" && (
        <section className="admin-section">
          <div className="section-heading">
            <h2>Commission receipts</h2>
            <p>{receipts.length} submitted</p>
          </div>

          {receipts.length ? (
            <div className="admin-card-grid">
              {receipts.map((receipt) => (
                <article className="admin-card" key={receipt.id}>
                  <Image
                    className="receipt-preview"
                    src={receipt.receipt_url}
                    alt={`Receipt from ${receipt.seller_name}`}
                    width={150}
                    height={180}
                  />
                  <div>
                    <p className="admin-status">{receipt.status}</p>
                    <h3>{receipt.seller_name}</h3>
                    <p>
                      <strong>{formatGmd(receipt.amount_gmd)}</strong>
                      {" · "}
                      {receipt.payment_method}
                    </p>
                    <p>Listing: {receipt.listing_reference}</p>
                    <p>Submitted {formatDate(receipt.created_at)}</p>

                    {receipt.status === "pending" && (
                      <div className="admin-actions">
                        <button
                          type="button"
                          disabled={pendingId === receipt.id}
                          onClick={() =>
                            reviewReceipt(receipt.id, "approved")
                          }
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="danger-button"
                          disabled={pendingId === receipt.id}
                          onClick={() =>
                            reviewReceipt(receipt.id, "rejected")
                          }
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">No commission receipts submitted.</p>
          )}
        </section>
      )}

      {tab === "listings" && (
        <section className="admin-section">
          <div className="section-heading">
            <h2>Listings moderation</h2>
            <p>{visibleListings.length} shown</p>
          </div>

          <div className="admin-filters">
            <label>
              <span>Search listings</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Title, description, or seller"
              />
            </label>
            <label>
              <span>Filter</span>
              <select
                value={listingFilter}
                onChange={(event) => setListingFilter(event.target.value)}
              >
                <option value="all">All listings</option>
                <option value="visible">Visible</option>
                <option value="hidden">Hidden</option>
                <option value="sold">Sold</option>
              </select>
            </label>
          </div>

          <div className="admin-list">
            {visibleListings.map((listing) => (
              <article className="moderation-row" key={listing.id}>
                <div>
                  <p className="admin-status">
                    {listing.is_hidden ? "hidden" : listing.status}
                  </p>
                  <h3>{listing.title}</h3>
                  <p>
                    {formatGmd(listing.price_gmd)} · {listing.category_name} ·{" "}
                    {listing.city_name}
                  </p>
                  <p>
                    Seller: {listing.seller_name} · Posted{" "}
                    {formatDate(listing.created_at)}
                  </p>
                </div>
                <div className="admin-actions">
                  <button
                    type="button"
                    disabled={pendingId === listing.id}
                    onClick={() =>
                      toggleListingVisibility(listing.id, !listing.is_hidden)
                    }
                  >
                    {listing.is_hidden
                      ? locale === "ar"
                        ? "إظهار"
                        : "Reveal"
                      : locale === "ar"
                        ? "إخفاء"
                        : "Hide"}
                  </button>
                  <button
                    type="button"
                    className="danger-button"
                    disabled={pendingId === listing.id}
                    onClick={() => deleteListing(listing.id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === "reports" && (
        <section className="admin-section">
          <div className="section-heading">
            <h2>Listing reports</h2>
            <p>{reports.length} submitted</p>
          </div>

          <div className="admin-list">
            {reports.map((report) => (
              <article className="report-row" key={report.id}>
                <div>
                  <p className="admin-status">{report.status}</p>
                  <h3>{report.listing_title}</h3>
                  <p>
                    {report.reason} · Reported by {report.reporter_name}
                  </p>
                  <p>{report.details}</p>
                  <p>Submitted {formatDate(report.created_at)}</p>
                </div>
                {report.status !== "resolved" && (
                  <div className="admin-actions">
                    {report.status === "pending" && (
                      <button
                        type="button"
                        disabled={pendingId === report.id}
                        onClick={() => updateReport(report.id, "reviewed")}
                      >
                        Mark Reviewed
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={pendingId === report.id}
                      onClick={() => updateReport(report.id, "resolved")}
                    >
                      Resolve
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

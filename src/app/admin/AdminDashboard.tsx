"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useMemo,
  useState,
  useEffect,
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
  receipt_path: string;
  seller_name: string;
  seller_phone: string;
  seller_is_verified: boolean;
};

export type ModerationListing = {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  price_gmd: number;
  status: "active" | "sold" | "hidden";
  is_hidden: boolean;
  created_at: string;
  category_name: string;
  city_name: string;
  seller_name: string;
  seller_phone: string;
  has_commission_receipt?: boolean;
};

export type ListingReport = {
  id: string;
  listing_id: string;
  reporter_id: string;
  reason: string;
  details: string;
  status: "pending" | "reviewed" | "resolved";
  admin_notes: string | null;
  admin_reply: string | null;
  created_at: string;
  listing_title: string;
  reporter_name: string;
  reporter_phone: string;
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
  const [replyingId, setReplyingId] = useState("");
  const [replyText, setReplyText] = useState("");
  const [localReceipts, setLocalReceipts] = useState(receipts);
  const [localReports, setLocalReports] = useState(reports);
  const [localListings, setLocalListings] = useState(listings);
  const [pendingId, setPendingId] = useState("");
  const [selectedReceiptUrl, setSelectedReceiptUrl] = useState<string | null>(null);
  const [selectedReceiptAlt, setSelectedReceiptAlt] = useState<string>("");
  const [receiptZoom, setReceiptZoom] = useState(1);
  const locale = useSyncExternalStore(
    subscribeToLocale,
    getLocaleSnapshot,
    getServerLocaleSnapshot,
  );
  const moderationListings = localListings;
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSelectedReceiptUrl(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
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
        (listingFilter === "sold" && listing.status === "sold") ||
        (listingFilter === "sold-unpaid" && listing.status === "sold" && !listing.has_commission_receipt);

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
  async function setSellerTrusted(
    sellerId: string,
    nextTrustedState: boolean,
  ) {
    const confirmMessage = nextTrustedState
      ? (locale === "ar" ? "هل تريد منح شارة البائع الموثوق لهذا المستخدم؟" : "Grant the Trusted Seller badge to this user?")
      : (locale === "ar" ? "هل أنت متأكد أنك تريد إزالة شارة البائع الموثوق من هذا المستخدم؟" : "Are you sure you want to remove the Trusted Seller badge from this user?");

    if (!window.confirm(confirmMessage)) {
      return;
    }

    setPendingId(sellerId);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc(
        "admin_set_seller_trusted",
        {
          target_seller_id: sellerId,
          new_trusted: nextTrustedState,
        },
      );

      if (rpcError) throw rpcError;

      setLocalReceipts((current) =>
        current.map((item) =>
          item.seller_id === sellerId
            ? { ...item, seller_is_verified: nextTrustedState }
            : item,
        ),
      );

      setSuccess(
        nextTrustedState
          ? (locale === "ar" ? "تم منح شارة البائع الموثوق بنجاح." : "Trusted Seller badge granted successfully.")
          : (locale === "ar" ? "تم إزالة شارة البائع الموثوق بنجاح." : "Trusted Seller badge revoked successfully."),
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

      setLocalListings((current) =>
        current.map((item) =>
          item.id === listingId
            ? {
                ...item,
                is_hidden: actualIsHidden,
                status: actualIsHidden ? "hidden" : "active",
              }
            : item,
        ),
      );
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
    if (!window.confirm(locale === "ar" ? "هل تريد حذف هذا الإعلان نهائياً؟" : "Delete this listing permanently?")) {
      return;
    }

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

      setLocalListings((current) => current.filter((item) => item.id !== listingId));
      setSuccess(locale === "ar" ? "تم حذف الإعلان." : "Listing deleted.");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPendingId("");
    }
  }
  async function deleteReceipt(receiptId: string, receiptPath: string) {
    if (!window.confirm(locale === "ar" ? "هل تريد حذف هذا الإيصال نهائياً؟" : "Delete this receipt permanently?")) {
      return;
    }

    setPendingId(receiptId);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();
      const { error: storageError } = await supabase.storage
        .from("commission-receipts")
        .remove([receiptPath]);

      if (storageError) {
        console.warn("Storage removal warning:", storageError.message);
      }

      const { error: deleteError } = await supabase
        .from("commission_receipts")
        .delete()
        .eq("id", receiptId);

      if (deleteError) throw deleteError;

      setLocalReceipts((current) => current.filter((item) => item.id !== receiptId));
      setSuccess(locale === "ar" ? "تم حذف الإيصال." : "Receipt deleted.");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPendingId("");
    }
  }

  async function updateReport(
    reportId: string,
    status: "pending" | "reviewed" | "resolved",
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

      setLocalReports((current) =>
        current.map((report) =>
          report.id === reportId ? { ...report, status } : report,
        ),
      );
      setSuccess(
        locale === "ar" ? "تم تحديث حالة البلاغ." : "Report status updated.",
      );
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPendingId("");
    }
  }

  async function deleteReport(reportId: string) {
    const confirmMessage = locale === "ar"
      ? "هل أنت متأكد أنك تريد حذف هذا البلاغ نهائياً؟"
      : "Are you sure you want to permanently delete this report?";

    if (!window.confirm(confirmMessage)) {
      return;
    }

    setPendingId(reportId);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from("listing_reports")
        .delete()
        .eq("id", reportId);

      if (deleteError) throw deleteError;

      setLocalReports((current) => current.filter((item) => item.id !== reportId));
      setSuccess(locale === "ar" ? "تم حذف البلاغ." : "Report deleted.");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPendingId("");
    }
  }


  async function submitAdminReply(reportId: string) {
    if (!replyText.trim()) return;

    setPendingId(reportId);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("listing_reports")
        .update({
          admin_reply: replyText.trim(),
          status: "resolved",
        })
        .eq("id", reportId);

      if (updateError) throw updateError;

      setLocalReports((current) =>
        current.map((report) =>
          report.id === reportId
            ? {
                ...report,
                admin_reply: replyText.trim(),
                status: "resolved",
              }
            : report,
        ),
      );
      setReplyingId("");
      setReplyText("");
      setSuccess(
        locale === "ar"
          ? "تم إرسال رد الإدارة وحل البلاغ."
          : "Admin reply sent and report resolved.",
      );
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
            <p>{localReceipts.length} submitted</p>
          </div>

          {localReceipts.length ? (
            <div className="admin-card-grid">
              {localReceipts.map((receipt) => {
                const cleanPhone = receipt.seller_phone.replace(/\D/g, "");
                const waUrl = cleanPhone ? `https://wa.me/${cleanPhone}` : "";
                const callUrl = receipt.seller_phone ? `tel:${receipt.seller_phone}` : "";

                return (
                  <article className="admin-card" key={receipt.id}>
                    <div
                      style={{ position: "relative", cursor: "pointer" }}
                      onClick={() => {
                        setSelectedReceiptUrl(receipt.receipt_url);
                        setSelectedReceiptAlt(`Receipt from ${receipt.seller_name}`);
                        setReceiptZoom(1);
                      }}
                      title={locale === "ar" ? "عرض الإيصال بالحجم الكامل" : "View Full Receipt"}
                    >
                      <Image
                        className="receipt-preview"
                        src={receipt.receipt_url}
                        alt={`Receipt from ${receipt.seller_name}`}
                        width={150}
                        height={180}
                      />
                      <div
                        style={{
                          position: "absolute",
                          bottom: "6px",
                          left: "6px",
                          right: "6px",
                          background: "rgba(0, 0, 0, 0.7)",
                          color: "#fff",
                          fontSize: "0.75rem",
                          padding: "4px 6px",
                          borderRadius: "4px",
                          textAlign: "center",
                          fontWeight: 700,
                        }}
                      >
                        {locale === "ar" ? "تكبير الإيصال" : "View Full Receipt"}
                      </div>
                    </div>
                    <div>
                      <p className="admin-status">{receipt.status}</p>
                      <div style={{ margin: "8px 0" }}>
                        <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: "4px", fontSize: "0.8rem", fontWeight: "bold", background: receipt.seller_is_verified ? "#16a34a" : "#cbd5e1", color: "#fff" }}>
                          {receipt.seller_is_verified ? (locale === "ar" ? "بائع موثوق" : "Trusted Seller") : (locale === "ar" ? "بائع عادي" : "Standard Seller")}
                        </span>
                      </div>
                      {receipt.seller_phone && (
                        <p className="admin-contact-info">
                          Phone: <strong>{receipt.seller_phone}</strong>
                        </p>
                      )}
                      <p>
                        <strong>{formatGmd(receipt.amount_gmd)}</strong>
                        {" · "}
                        {receipt.payment_method}
                      </p>
                      <p>Listing: {receipt.listing_reference}</p>
                      <p>Submitted {formatDate(receipt.created_at)}</p>

                      <div className="admin-contact-actions" style={{ display: "flex", gap: "8px", margin: "10px 0", flexWrap: "wrap" }}>
                        {waUrl && (
                          <a
                            className="whatsapp-button"
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{ padding: "6px 12px", fontSize: "0.85rem", borderRadius: "6px" }}
                          >
                            WhatsApp
                          </a>
                        )}
                        {callUrl && (
                          <a
                            className="call-button"
                            href={callUrl}
                            style={{ padding: "6px 12px", fontSize: "0.85rem", borderRadius: "6px", background: "#334155", color: "#fff", textDecoration: "none" }}
                          >
                            Call
                          </a>
                        )}
                      </div>

                      <div className="admin-actions" style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}>
                        {receipt.status === "pending" && (
                          <>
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
                          </>
                        )}
                        {receipt.seller_is_verified ? (
                          <button
                            type="button"
                            className="danger-button"
                            disabled={pendingId === receipt.seller_id}
                            onClick={() => setSellerTrusted(receipt.seller_id, false)}
                            style={{ background: "#dc2626", color: "#fff" }}
                          >
                            {locale === "ar" ? "إلغاء شارة الموثوق" : "Revoke Trusted"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={pendingId === receipt.seller_id}
                            onClick={() => setSellerTrusted(receipt.seller_id, true)}
                            style={{ background: "#16a34a", color: "#fff" }}
                          >
                            {locale === "ar" ? "منح شارة الموثوق" : "Grant Trusted"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="danger-button"
                          disabled={pendingId === receipt.id}
                          onClick={() => deleteReceipt(receipt.id, receipt.receipt_path)}
                        >
                          Delete Receipt
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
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
                <option value="sold-unpaid">Sold &amp; Unpaid</option>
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
                  <h3>
                    <Link
                      href={`/listings/${listing.id}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: "inherit", textDecoration: "underline" }}
                    >
                      {listing.title}
                    </Link>
                  </h3>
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
                  <Link
                    className="call-button"
                    href={`/listings/${listing.id}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ padding: "8px 12px", fontSize: "0.85rem", borderRadius: "8px", background: "#0284c7", color: "#fff", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px" }}
                  >
                    {locale === "ar" ? "معاينة الإعلان" : "View / Inspect Ad"}
                  </Link>
                  {listing.status === "sold" && !listing.has_commission_receipt && listing.seller_phone && (
                    <a
                      className="whatsapp-button"
                      href={`https://wa.me/${listing.seller_phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hello ${listing.seller_name}, this is an admin reminder from Gambia Market regarding your sold listing "${listing.title}". Please submit your commission payment receipt on the platform. Thank you!`)}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ padding: "8px 12px", fontSize: "0.85rem", borderRadius: "8px", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px" }}
                    >
                      Remind on WhatsApp
                    </a>
                  )}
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
            <p>{localReports.length} submitted</p>
          </div>

          <div className="admin-list">
            {localReports.map((report) => {
              const cleanReporterPhone = report.reporter_phone.replace(/\D/g, "");
              const waReporterUrl = cleanReporterPhone ? `https://wa.me/${cleanReporterPhone}` : "";
              const callReporterUrl = report.reporter_phone ? `tel:${report.reporter_phone}` : "";

              return (
                <article className="report-row" key={report.id} style={{ display: "block" }}>
                  <div style={{ marginBottom: "12px" }}>
                    <p className="admin-status">{report.status}</p>
                    <h3>
                      <Link
                        href={`/listings/${report.listing_id}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: "inherit", textDecoration: "underline" }}
                      >
                        {report.listing_title}
                      </Link>
                    </h3>
                    <div style={{ display: "flex", gap: "8px", margin: "6px 0", flexWrap: "wrap" }}>
                      <Link
                        className="call-button"
                        href={`/listings/${report.listing_id}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ padding: "4px 10px", fontSize: "0.8rem", borderRadius: "6px", background: "#0284c7", color: "#fff", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "4px" }}
                      >
                        {locale === "ar" ? "معاينة الإعلان المبلغ عنه" : "Inspect Reported Listing"}
                      </Link>
                    </div>
                    <p>
                      <strong>Violation Reason:</strong> {report.reason}
                    </p>
                    <p>
                      <strong>Reporter Details:</strong> {report.reporter_name}
                      {report.reporter_phone && ` (${report.reporter_phone})`}
                    </p>
                    <p>
                      <strong>Violation Details:</strong> {report.details}
                    </p>
                    {report.admin_reply && (
                      <p style={{ background: "#f0fdf4", padding: "8px 12px", borderRadius: "6px", color: "#166534", marginTop: "8px" }}>
                        <strong>Admin Reply:</strong> {report.admin_reply}
                      </p>
                    )}
                    <p>Submitted {formatDate(report.created_at)}</p>

                    {(waReporterUrl || callReporterUrl) && (
                      <div style={{ display: "flex", gap: "8px", margin: "8px 0", flexWrap: "wrap" }}>
                        {waReporterUrl && (
                          <a
                            className="whatsapp-button"
                            href={waReporterUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{ padding: "4px 10px", fontSize: "0.8rem", borderRadius: "4px" }}
                          >
                            WhatsApp Reporter
                          </a>
                        )}
                        {callReporterUrl && (
                          <a
                            className="call-button"
                            href={callReporterUrl}
                            style={{ padding: "4px 10px", fontSize: "0.8rem", borderRadius: "4px", background: "#334155", color: "#fff", textDecoration: "none" }}
                          >
                            Call Reporter
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "12px" }}>
                    <div className="admin-actions" style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                      <select
                        value={report.status}
                        onChange={(e) => updateReport(report.id, e.target.value as any)}
                        style={{ padding: "6px 10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                        disabled={pendingId === report.id}
                      >
                        <option value="pending">Pending</option>
                        <option value="reviewed">Reviewed</option>
                        <option value="resolved">Resolved</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setReplyingId(replyingId === report.id ? "" : report.id);
                          setReplyText(report.admin_reply || "");
                        }}
                        style={{ padding: "6px 12px", borderRadius: "6px", background: "#0284c7", color: "#fff", border: "none" }}
                      >
                        {replyingId === report.id ? "Cancel Reply" : "Reply to Reporter"}
                      </button>

                      <button
                        type="button"
                        className="danger-button"
                        disabled={pendingId === report.id}
                        onClick={() => deleteReport(report.id)}
                      >
                        Delete Report
                      </button>
                    </div>

                    {replyingId === report.id && (
                      <div style={{ marginTop: "12px", display: "grid", gap: "8px" }}>
                        <textarea
                          rows={3}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Type your reply to the reporter..."
                          style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                        />
                        <div>
                          <button
                            type="button"
                            disabled={pendingId === report.id || !replyText.trim()}
                            onClick={() => submitAdminReply(report.id)}
                            style={{ padding: "6px 16px", borderRadius: "6px", background: "#16a34a", color: "#fff", border: "none", fontWeight: "bold" }}
                          >
                            Send Reply & Resolve
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
      {selectedReceiptUrl && (
      <div
        className="fixed inset-0 z-50 bg-black/80 flex flex-col items-center justify-center p-4 select-none"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setSelectedReceiptUrl(null);
            setReceiptZoom(1);
          }
        }}
      >
        {/* Top bar controls */}
        <div className="absolute top-4 right-4 flex items-center gap-3 z-10">
          <a
            href={selectedReceiptUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded bg-white/20 hover:bg-white/30 text-white text-sm font-semibold transition"
          >
            {locale === "ar" ? "فتح الصورة في تبويب جديد" : "Open Image in New Tab"}
          </a>
          <button
            type="button"
            onClick={() => {
              setReceiptZoom((prev) => Math.min(prev + 0.5, 3));
            }}
            className="px-3 py-1.5 rounded bg-white/20 hover:bg-white/30 text-white text-sm font-semibold transition"
            title="Zoom In"
          >
            {locale === "ar" ? "تكبير (+)" : "Zoom In (+)"}
          </button>
          <button
            type="button"
            onClick={() => {
              setReceiptZoom((prev) => Math.max(prev - 0.5, 1));
            }}
            className="px-3 py-1.5 rounded bg-white/20 hover:bg-white/30 text-white text-sm font-semibold transition"
            title="Zoom Out"
          >
            {locale === "ar" ? "تصغير (-)" : "Zoom Out (-)"}
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedReceiptUrl(null);
              setReceiptZoom(1);
            }}
            className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white text-xl font-bold transition"
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        {/* Main Image Container */}
        <div
          className="w-full h-full flex items-center justify-center p-8 overflow-auto"
          onClick={() => {
            setReceiptZoom((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1));
          }}
        >
          <div
            className="relative transition-transform duration-200 ease-out flex items-center justify-center"
            style={{
              transform: `scale(${receiptZoom})`,
              transformOrigin: "center center",
              cursor: receiptZoom > 1 ? "zoom-out" : "zoom-in",
              maxWidth: "90vw",
              maxHeight: "85vh",
              width: "100%",
              height: "100%",
            }}
          >
            <Image
              src={selectedReceiptUrl}
              alt={selectedReceiptAlt || "Receipt"}
              fill
              className="object-contain"
              sizes="100vw"
              priority
            />
          </div>
        </div>

        {/* Bottom Hint */}
        <div className="absolute bottom-4 left-0 right-0 text-center text-white/70 text-xs pointer-events-none z-10">
          {locale === "ar"
            ? "اضغط على مفتاح Esc للإغلاق، أو انقر على الصورة لتكبيرها، أو استخدم أزرار الزوم بالأعلى."
            : "Press Escape to close, click image to zoom, or use the zoom buttons above."}
        </div>
      </div>
    )}
  </main>
  );
}

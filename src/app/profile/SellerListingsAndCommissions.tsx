"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { translate } from "@/lib/translations";

export type SellerListing = {
  id: string;
  title: string;
  price_gmd: number;
  status: "active" | "sold" | "hidden";
  is_hidden: boolean;
  created_at: string;
  category_name: string;
  city_name: string;
};

export type SellerCommissionReceipt = {
  id: string;
  listing_reference: string;
  amount_gmd: number;
  payment_method: string;
  receipt_path: string;
  receipt_url: string;
  status: "pending" | "approved" | "rejected";
  admin_notes: string | null;
  created_at: string;
  reviewed_at: string | null;
};

type Props = {
  initialListings: SellerListing[];
  initialReceipts: SellerCommissionReceipt[];
  locale: "en" | "ar";
};

function formatGmd(amount: number) {
  return `GMD ${amount.toLocaleString("en-GM", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(dateString: string) {
  try {
    return new Intl.DateTimeFormat("en-GM", { dateStyle: "medium", timeStyle: "short" }).format(new Date(dateString));
  } catch {
    return dateString;
  }
}

export default function SellerListingsAndCommissions({ initialListings, initialReceipts, locale }: Props) {
  const [listings, setListings] = useState<SellerListing[]>(initialListings);
  const [receipts] = useState<SellerCommissionReceipt[]>(initialReceipts);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleToggleStatus(listingId: string, currentStatus: string) {
    setPending(true);
    setError("");
    setSuccess("");
    const nextStatus = currentStatus === "sold" ? "active" : "sold";
    try {
      const supabase = createClient();
      const { error: err } = await supabase.from("listings").update({ status: nextStatus }).eq("id", listingId);
      if (err) throw err;
      setListings((curr) => curr.map((item) => item.id === listingId ? { ...item, status: nextStatus as any } : item));
      setSuccess(translate(locale, "Listing updated successfully."));
    } catch (e) {
      setError(e instanceof Error ? e.message : translate(locale, "Something went wrong."));
    } finally {
      setPending(false);
    }
  }

  async function handleDeleteListing(listingId: string) {
    if (!window.confirm(translate(locale, "Delete this listing permanently?"))) return;
    setPending(true);
    setError("");
    setSuccess("");
    try {
      const supabase = createClient();
      const { error: err } = await supabase.from("listings").delete().eq("id", listingId);
      if (err) throw err;
      setListings((curr) => curr.filter((item) => item.id !== listingId));
      setSuccess(translate(locale, "Listing deleted."));
    } catch (e) {
      setError(e instanceof Error ? e.message : translate(locale, "Something went wrong."));
    } finally {
      setPending(false);
    }
  }

  async function handleSaveEdit(listingId: string) {
    if (!editTitle.trim()) return;
    const priceNum = parseFloat(editPrice);
    if (isNaN(priceNum) || priceNum <= 0) return;
    setPending(true);
    setError("");
    setSuccess("");
    try {
      const supabase = createClient();
      const { error: err } = await supabase.from("listings").update({ title: editTitle.trim(), price_gmd: priceNum }).eq("id", listingId);
      if (err) throw err;
      setListings((curr) => curr.map((item) => item.id === listingId ? { ...item, title: editTitle.trim(), price_gmd: priceNum } : item));
      setEditingId(null);
      setSuccess(translate(locale, "Listing updated successfully."));
    } catch (e) {
      setError(e instanceof Error ? e.message : translate(locale, "Something went wrong."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: "32px", marginTop: "28px" }}>
      {error && <p role="alert" className="form-error">{error}</p>}
      {success && <p role="status" className="form-success">{success}</p>}

      {/* Listings */}
      <div style={{ display: "grid", gap: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: "800", margin: 0 }}>{translate(locale, "My Listings")}</h2>
            <p style={{ fontSize: "0.9rem", color: "var(--muted)", margin: "4px 0 0" }}>{translate(locale, "Manage your own listings, change their status, or delete them.")}</p>
          </div>
          <Link href="/listings/new" style={{ background: "var(--primary, #0284c7)", color: "#fff", padding: "8px 16px", borderRadius: "8px", fontWeight: "700", textDecoration: "none" }}>
            {locale === "ar" ? "+ إضافة إعلان جديد" : "+ Post New Listing"}
          </Link>
        </div>

        {listings.length === 0 ? (
          <p style={{ color: "var(--muted)", fontSize: "0.9rem", background: "var(--surface-soft, #f8fafc)", padding: "16px", borderRadius: "8px" }}>
            {translate(locale, "You have not posted any listings yet.")}
          </p>
        ) : (
          <div style={{ display: "grid", gap: "14px" }}>
            {listings.map((l) => {
              const editing = editingId === l.id;
              const sold = l.status === "sold";
              return (
                <div key={l.id} style={{ background: "var(--surface-soft, #f8fafc)", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px", display: "grid", gap: "12px" }}>
                  {editing ? (
                    <div style={{ display: "grid", gap: "10px" }}>
                      <strong>{translate(locale, "Edit listing")}</strong>
                      <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} maxLength={100} style={{ padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }} />
                      <input type="number" step="0.01" min="0" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} style={{ padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }} />
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button type="button" disabled={pending} onClick={() => handleSaveEdit(l.id)} style={{ background: "#16a34a", color: "#fff", border: "none", padding: "6px 12px", borderRadius: "6px", fontWeight: "700", cursor: "pointer" }}>{translate(locale, "Save changes")}</button>
                        <button type="button" disabled={pending} onClick={() => setEditingId(null)} style={{ background: "#e2e8f0", color: "#334155", border: "none", padding: "6px 12px", borderRadius: "6px", fontWeight: "600", cursor: "pointer" }}>{translate(locale, "Cancel")}</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}>
                        <div>
                          <Link href={`/listings/${l.id}`} style={{ fontWeight: "700", color: "var(--primary, #0284c7)", textDecoration: "none", fontSize: "1.05rem" }}>{l.title}</Link>
                          <p style={{ fontSize: "0.85rem", color: "var(--muted)", margin: "4px 0 0" }}>{l.category_name} • {l.city_name} • {formatDate(l.created_at)}</p>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ background: sold ? "#fee2e2" : "#dcfce7", color: sold ? "#991b1b" : "#166534", padding: "4px 10px", borderRadius: "6px", fontSize: "0.78rem", fontWeight: "700" }}>
                            {sold ? translate(locale, "Sold") : translate(locale, "Available")}
                          </span>
                          <span style={{ fontWeight: "800" }}>{formatGmd(l.price_gmd)}</span>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "8px", borderTop: "1px solid #e2e8f0", paddingTop: "10px" }}>
                        <button type="button" disabled={pending} onClick={() => handleToggleStatus(l.id, l.status)} style={{ background: "#f1f5f9", border: "1px solid #cbd5e1", padding: "4px 10px", borderRadius: "6px", fontSize: "0.8rem", fontWeight: "600", cursor: "pointer" }}>
                          {sold ? (locale === "ar" ? "تمييز كمتاح" : "Mark Available") : (locale === "ar" ? "تمييز كمباع" : "Mark Sold")}
                        </button>
                        <button type="button" disabled={pending} onClick={() => { setEditingId(l.id); setEditTitle(l.title); setEditPrice(String(l.price_gmd)); }} style={{ background: "#f1f5f9", border: "1px solid #cbd5e1", padding: "4px 10px", borderRadius: "6px", fontSize: "0.8rem", fontWeight: "600", cursor: "pointer" }}>
                          {translate(locale, "Edit")}
                        </button>
                        <button type="button" disabled={pending} onClick={() => handleDeleteListing(l.id)} style={{ background: "#fef2f2", color: "#991b1b", border: "1px solid #fecaca", padding: "4px 10px", borderRadius: "6px", fontSize: "0.8rem", fontWeight: "600", cursor: "pointer" }}>
                          {translate(locale, "Delete")}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Commission Receipts */}
      <div style={{ display: "grid", gap: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: "800", margin: 0 }}>{translate(locale, "Commission Receipts")}</h2>
            <p style={{ fontSize: "0.9rem", color: "var(--muted)", margin: "4px 0 0" }}>{translate(locale, "Track your submitted commission receipts and admin notes.")}</p>
          </div>
          <Link href="/commission" style={{ background: "#16a34a", color: "#fff", padding: "8px 16px", borderRadius: "8px", fontWeight: "700", textDecoration: "none" }}>
            {locale === "ar" ? "+ رفع إيصال عمولة" : "+ Submit Receipt"}
          </Link>
        </div>

        {receipts.length === 0 ? (
          <p style={{ color: "var(--muted)", fontSize: "0.9rem", background: "var(--surface-soft, #f8fafc)", padding: "16px", borderRadius: "8px" }}>
            {translate(locale, "You have not submitted any commission receipts yet.")}
          </p>
        ) : (
          <div style={{ display: "grid", gap: "14px" }}>
            {receipts.map((r) => {
              const bg = r.status === "approved" ? "#dcfce7" : r.status === "rejected" ? "#fee2e2" : "#fef9c3";
              const col = r.status === "approved" ? "#166534" : r.status === "rejected" ? "#991b1b" : "#854d0e";
              const txt = r.status === "approved" ? translate(locale, "Approved") : r.status === "rejected" ? translate(locale, "Rejected") : translate(locale, "Pending Review");
              return (
                <div key={r.id} style={{ background: "var(--surface-soft, #f8fafc)", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px", display: "grid", gap: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}>
                    <div>
                      <p style={{ fontSize: "0.8rem", color: "var(--muted)", margin: 0 }}>{translate(locale, "Listing Reference")}:</p>
                      <strong>{r.listing_reference}</strong>
                      <p style={{ fontSize: "0.85rem", color: "var(--muted)", margin: "4px 0 0" }}>{r.payment_method.toUpperCase()} • {formatDate(r.created_at)}</p>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <span style={{ background: bg, color: col, padding: "4px 10px", borderRadius: "6px", fontSize: "0.78rem", fontWeight: "800" }}>{txt}</span>
                      <span style={{ fontWeight: "800" }}>{formatGmd(r.amount_gmd)}</span>
                    </div>
                  </div>
                  {r.receipt_url && (
                    <a href={r.receipt_url} target="_blank" rel="noreferrer">
                      <Image src={r.receipt_url} alt="Receipt" width={120} height={80} style={{ objectFit: "cover", borderRadius: "6px", border: "1px solid #cbd5e1" }} />
                    </a>
                  )}
                  {r.admin_notes && (
                    <div style={{ background: "#fff", borderLeft: `4px solid ${col}`, padding: "10px", borderRadius: "0 8px 8px 0" }}>
                      <p style={{ fontSize: "0.8rem", fontWeight: "800", color: col, margin: "0 0 2px" }}>{translate(locale, "Admin Notes")}:</p>
                      <p style={{ fontSize: "0.88rem", margin: 0 }}>{r.admin_notes}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

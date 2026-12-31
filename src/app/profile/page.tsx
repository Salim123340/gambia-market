import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  createClient,
  isAuthSessionMissingError,
} from "@/lib/supabase/server";
import ProfileForm from "./ProfileForm";
import SellerListingsAndCommissions from "./SellerListingsAndCommissions";

async function ProfileContent() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && !isAuthSessionMissingError(authError)) {
    throw new Error(`Unable to verify your session: ${authError.message}`);
  }
  if (!user) redirect("/login?next=/profile");

  const [profileResult, roleResult, reportsResult, listingsResult, receiptsResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name,phone,locale,status,is_verified,avatar_url,created_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("listing_reports")
      .select("id,listing_id,reason,details,status,admin_reply,created_at,listing:listings(title)")
      .eq("reporter_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("listings")
      .select("id,title,price_gmd,status,is_hidden,created_at,category:categories(name),city:cities(name)")
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("commission_receipts")
      .select("id,listing_reference,amount_gmd,payment_method,receipt_path,status,admin_notes,created_at,reviewed_at")
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  if (profileResult.error) {
    throw new Error(`Unable to load your profile: ${profileResult.error.message}`);
  }

  const profile = profileResult.data;
  const userRole = roleResult.data?.role ?? "user";
  const reports = reportsResult.data ?? [];
  const rawListings = listingsResult.data ?? [];
  const rawReceipts = receiptsResult.data ?? [];

  const unreadRepliesCount = reports.filter((r) => r.admin_reply && r.admin_reply.trim() !== "").length;

  const locale =
    profile?.locale === "ar" || profile?.locale === "en"
      ? profile.locale
      : "en";

  const receipts = await Promise.all(
    rawReceipts.map(async (receipt) => {
      let receiptUrl = "";
      if (receipt.receipt_path) {
        const { data: signedData } = await supabase.storage
          .from("commission-receipts")
          .createSignedUrl(receipt.receipt_path, 60 * 60);
        receiptUrl = signedData?.signedUrl ?? "";
      }
      return {
        ...receipt,
        receipt_url: receiptUrl,
      };
    })
  );

  const listings = rawListings.map((item) => {
    const categoryRef = item.category as any;
    const cityRef = item.city as any;
    return {
      id: item.id,
      title: item.title,
      price_gmd: item.price_gmd,
      status: item.status,
      is_hidden: item.is_hidden,
      created_at: item.created_at,
      category_name: Array.isArray(categoryRef) ? categoryRef[0]?.name ?? "" : categoryRef?.name ?? "",
      city_name: Array.isArray(cityRef) ? cityRef[0]?.name ?? "" : cityRef?.name ?? "",
    };
  });

  return (
    <main className="form-page">
      <section className="form-shell profile-shell">
        <div className="form-heading">
          <p className="eyebrow">Your account</p>
          <h1>Profile</h1>
          <p>Manage your public name and language preference.</p>
        </div>

        <dl className="profile-details">
          <div>
            <dt>Phone</dt>
            <dd>{profile?.phone ?? user.phone ?? "Not set"}</dd>
          </div>
          <div>
            <dt>Account status</dt>
            <dd>{profile?.status ?? "active"}</dd>
          </div>
          <div>
            <dt>Seller status</dt>
            <dd>
              {profile?.is_verified ? "Trusted seller" : "Standard seller"}
            </dd>
          </div>
        </dl>

        <SellerListingsAndCommissions
          initialListings={listings}
          initialReceipts={receipts}
          locale={locale}
        />

        <div style={{ display: "grid", gap: "16px", marginTop: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
            <h2 style={{ fontSize: "1.15rem", fontWeight: "800", color: "var(--foreground)" }}>
              My Reported Listings &amp; Admin Replies
            </h2>
            {unreadRepliesCount > 0 && (
              <span
                style={{
                  background: "#16a34a",
                  color: "#fff",
                  padding: "4px 10px",
                  borderRadius: "999px",
                  fontSize: "0.8rem",
                  fontWeight: "700",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                }}
              >
                ● {unreadRepliesCount} Admin {unreadRepliesCount === 1 ? "Reply" : "Replies"}
              </span>
            )}
          </div>

          {reports.length === 0 ? (
            <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
              You have not submitted any listing reports.
            </p>
          ) : (
            <div style={{ display: "grid", gap: "12px" }}>
              {reports.map((report) => {
                const listingRef = report.listing as any;
                const listingTitle = Array.isArray(listingRef)
                  ? listingRef[0]?.title ?? "Listing"
                  : listingRef?.title ?? "Listing";
                const hasReply = Boolean(report.admin_reply && report.admin_reply.trim() !== "");
                return (
                  <div
                    key={report.id}
                    style={{
                      background: "var(--surface-soft, #f8fafc)",
                      border: hasReply ? "2px solid #16a34a" : "1px solid #e2e8f0",
                      borderRadius: "10px",
                      padding: "16px",
                      display: "grid",
                      gap: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                      <div>
                        <Link
                          href={`/listings/${report.listing_id}`}
                          style={{ fontWeight: "700", color: "var(--primary, #0284c7)", textDecoration: "none" }}
                        >
                          {listingTitle}
                        </Link>
                        <p style={{ fontSize: "0.85rem", color: "var(--muted)", margin: "4px 0 0" }}>
                          Reason: <strong>{report.reason}</strong> • Status: <span style={{ textTransform: "capitalize", fontWeight: "600" }}>{report.status}</span>
                        </p>
                      </div>
                      {hasReply ? (
                        <span
                          style={{
                            background: "#dcfce7",
                            color: "#166534",
                            border: "1px solid #bbf7d0",
                            padding: "4px 10px",
                            borderRadius: "6px",
                            fontSize: "0.78rem",
                            fontWeight: "800",
                            flexShrink: 0,
                          }}
                        >
                          Admin Replied
                        </span>
                      ) : (
                        <span
                          style={{
                            background: "#f1f5f9",
                            color: "#475569",
                            padding: "4px 10px",
                            borderRadius: "6px",
                            fontSize: "0.78rem",
                            fontWeight: "600",
                            flexShrink: 0,
                          }}
                        >
                          Pending Review
                        </span>
                      )}
                    </div>

                    <p style={{ fontSize: "0.9rem", color: "var(--foreground)", margin: "4px 0 0" }}>
                      {report.details}
                    </p>

                    {hasReply && (
                      <div
                        style={{
                          background: "#f0fdf4",
                          borderLeft: "4px solid #16a34a",
                          padding: "10px 14px",
                          borderRadius: "0 8px 8px 0",
                          marginTop: "8px",
                          display: "grid",
                          gap: "6px",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                          <p style={{ fontSize: "0.8rem", fontWeight: "800", color: "#166534", margin: 0 }}>
                            Admin Reply:
                          </p>
                          <a
                            href={`https://wa.me/2207000000?text=${encodeURIComponent(`Hello Gambia Market Support, I am contacting you regarding my reported listing "${listingTitle}".`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="whatsapp-button"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              padding: "4px 10px",
                              fontSize: "0.78rem",
                              fontWeight: "700",
                              borderRadius: "6px",
                              textDecoration: "none",
                            }}
                          >
                            Contact Support on WhatsApp
                          </a>
                        </div>
                        <p style={{ fontSize: "0.9rem", color: "#14532d", margin: 0, whiteSpace: "pre-wrap" }}>
                          {report.admin_reply}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <ProfileForm
          userId={user.id}
          initialFullName={profile?.full_name ?? ""}
          initialLocale={locale}
          initialAvatarUrl={(profile as any)?.avatar_url ?? null}
          role={userRole}
          isVerified={Boolean(profile?.is_verified)}
        />

        <form action="/auth/sign-out" method="post" className="sign-out-form">
          <button type="submit" className="danger-button">
            Sign out
          </button>
        </form>
      </section>
    </main>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<main className="page-loading">Loading profile…</main>}>
      <ProfileContent />
    </Suspense>
  );
}

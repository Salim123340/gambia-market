
import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  createClient,
  isAuthSessionMissingError,
} from "@/lib/supabase/server";
import AdminDashboard, {
  type CommissionReceipt,
  type ListingReport,
  type ModerationListing,
} from "./AdminDashboard";

type Relation = Record<string, unknown>;

function getRelation(relation: unknown): Relation | null {
  if (Array.isArray(relation)) {
    const first = relation[0];
    return first && typeof first === "object"
      ? (first as Relation)
      : null;
  }
  return relation && typeof relation === "object"
    ? (relation as Relation)
    : null;
}

function getName(relation: unknown) {
  const item = getRelation(relation);
  return typeof item?.full_name === "string" && item.full_name.trim()
    ? item.full_name
    : "Gambia Market member";
}

function getPhone(relation: unknown) {
  const item = getRelation(relation);
  return typeof item?.phone === "string" ? item.phone : "";
}

function getIsVerified(relation: unknown) {
  const item = getRelation(relation);
  return Boolean(item?.is_verified);
}

async function AdminContent() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && !isAuthSessionMissingError(authError)) {
    throw new Error(`Unable to verify your session: ${authError.message}`);
  }

  if (!user) redirect("/");

  const { data: role, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError) {
    throw new Error(`Unable to verify admin access: ${roleError.message}`);
  }

  if (role?.role !== "admin") redirect("/");

  const [receiptsResult, listingsResult, reportsResult, approvedReceiptsResult] = await Promise.all([
    supabase
      .from("commission_receipts")
      .select(
        "id,seller_id,listing_reference,amount_gmd,payment_method,receipt_path,status,created_at,reviewed_at,seller:profiles(full_name,phone,is_verified)",
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("listings")
      .select(
        "id,seller_id,title,description,price_gmd,status,is_hidden,created_at,category:categories(name),city:cities(name),seller:profiles(full_name,phone)",
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("listing_reports")
      .select(
        "id,listing_id,reporter_id,reason,details,status,admin_notes,admin_reply,created_at,listing:listings(title),reporter:profiles(full_name,phone)",
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("commission_receipts")
      .select("listing_reference, status")
      .eq("status", "approved"),
  ]);

  if (receiptsResult.error) {
    throw new Error(
      `Unable to load commission receipts: ${receiptsResult.error.message}`,
    );
  }
  if (listingsResult.error) {
    throw new Error(
      `Unable to load listings: ${listingsResult.error.message}`,
    );
  }
  if (reportsResult.error) {
    throw new Error(`Unable to load reports: ${reportsResult.error.message}`);
  }

  const approvedListingRefs = new Set(
    (approvedReceiptsResult.data ?? []).map((r) => r.listing_reference)
  );

  const receiptUrls = await Promise.all(
    (receiptsResult.data ?? []).map(async (receipt) => {
      const { data, error } = await supabase.storage
        .from("commission-receipts")
        .createSignedUrl(receipt.receipt_path, 60 * 60);

      if (error) {
        throw new Error(
          `Unable to preview commission receipt: ${error.message}`,
        );
      }

      return data.signedUrl;
    }),
  );

  const receipts: CommissionReceipt[] = (receiptsResult.data ?? []).map(
    (receipt, index) => ({
      id: receipt.id,
      seller_id: receipt.seller_id,
      listing_reference: receipt.listing_reference,
      amount_gmd: Number(receipt.amount_gmd),
      payment_method: receipt.payment_method,
      status: receipt.status,
      created_at: receipt.created_at,
      reviewed_at: receipt.reviewed_at,
      receipt_url: receiptUrls[index],
      receipt_path: receipt.receipt_path,
      seller_name: getName(receipt.seller),
      seller_phone: getPhone(receipt.seller),
      seller_is_verified: getIsVerified(receipt.seller),
    }),
  );

  const listings: ModerationListing[] = (listingsResult.data ?? []).map(
    (listing) => {
      const category = getRelation(listing.category);
      const city = getRelation(listing.city);
      const hasReceipt = approvedListingRefs.has(listing.id) || approvedListingRefs.has(listing.title);

      return {
        id: listing.id,
        seller_id: listing.seller_id,
        title: listing.title,
        description: listing.description,
        price_gmd: Number(listing.price_gmd),
        status: listing.status,
        is_hidden: listing.is_hidden,
        created_at: listing.created_at,
        category_name:
          typeof category?.name === "string" ? category.name : "Category",
        city_name: typeof city?.name === "string" ? city.name : "Gambia",
        seller_name: getName(listing.seller),
        seller_phone: getPhone(listing.seller),
        has_commission_receipt: hasReceipt,
      };
    },
  );

  const reports: ListingReport[] = (reportsResult.data ?? []).map((report) => {
    const listing = getRelation(report.listing);

    return {
      id: report.id,
      listing_id: report.listing_id,
      reporter_id: report.reporter_id,
      reason: report.reason,
      details: report.details,
      status: report.status,
      admin_notes: report.admin_notes,
      admin_reply: report.admin_reply ?? null,
      created_at: report.created_at,
      listing_title:
        typeof listing?.title === "string" ? listing.title : "Deleted listing",
      reporter_name: getName(report.reporter),
      reporter_phone: getPhone(report.reporter),
    };
  });

  return (
    <AdminDashboard
      receipts={receipts}
      listings={listings}
      reports={reports}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<main className="page-loading">Loading admin…</main>}>
      <AdminContent />
    </Suspense>
  );
}

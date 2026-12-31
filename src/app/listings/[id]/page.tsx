import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import ListingActions from "./ListingActions";
import ListingComments, { type ListingComment } from "./ListingComments";
import ReportListing from "./ReportListing";
import ListingGallery from "./ListingGallery";
import { UserAvatar, AdminBadge, VerifiedSellerBadge, UserIdentity } from "@/components/UserBadgesAndAvatar";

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

function isVideoUrl(url: string): boolean {
  const cleanUrl = url.split("#")[0].split("?")[0];
  const extension = cleanUrl.split(".").pop()?.toLowerCase();
  return ["mp4", "mov", "webm", "quicktime"].includes(extension || "");
}

function formatPrice(price: number) {
  return `GMD ${price.toLocaleString("en-GM", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(dateString: string) {
  return new Intl.DateTimeFormat("en-GM", {
    dateStyle: "long",
  }).format(new Date(dateString));
}

function formatCondition(condition: string) {
  return condition.charAt(0).toUpperCase() + condition.slice(1);
}

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (process.env.NEXT_PUBLIC_VERCEL_URL ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}` : "https://gambiamarket.com");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();

  const listingResult = await supabase
    .from("listings")
    .select("title,description,price_gmd,images,city:cities(name)")
    .eq("id", id)
    .maybeSingle();

  if (listingResult.error || !listingResult.data) {
    return {
      title: "Listing | Gambia Market",
      description: "View this listing on Gambia Market.",
    };
  }

  const listing = listingResult.data;
  const cityName = getRelation(listing.city)?.name ? String(getRelation(listing.city)?.name) : "Gambia";
  const priceFormatted = formatPrice(Number(listing.price_gmd));
  const title = `${listing.title} - ${priceFormatted} | Gambia Market`;
  const shortDesc = listing.description?.slice(0, 140) || "";
  const description = `${cityName} - ${shortDesc}`;

  const images = Array.isArray(listing.images) ? listing.images : [];
  const firstImageUrl = images.find((url) => !isVideoUrl(url)) || null;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${siteUrl}/listings/${id}`,
      siteName: "Gambia Market",
      images: firstImageUrl ? [{ url: firstImageUrl, width: 1200, height: 630, alt: listing.title }] : [],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: firstImageUrl ? [firstImageUrl] : [],
    },
  };
}

async function ListingDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;
  if (user) {
    try {
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      isAdmin = !!roleData;
    } catch {
      isAdmin = false;
    }
  }

  const listingResult = await supabase
    .from("listings")
    .select(
      "id,seller_id,title,description,price_gmd,images,phone,condition,status,is_hidden,created_at,category:categories(name),city:cities(name)",
    )
    .eq("id", id)
    .maybeSingle();

  if (listingResult.error) {
    throw new Error(
      `Unable to load listing: ${listingResult.error.message}`,
    );
  }

  if (!listingResult.data) notFound();

  const listing = listingResult.data;
  if (listing.is_hidden && !isAdmin && user?.id !== listing.seller_id) {
    notFound();
  }
  const category = getRelation(listing.category);
  const city = getRelation(listing.city);

  let sellerProfile: { full_name?: string | null; avatar_url?: string | null; created_at?: string | null } | null = null;
  if (listing.seller_id) {
    try {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, avatar_url, created_at")
        .eq("id", listing.seller_id)
        .maybeSingle();
      sellerProfile = data;
    } catch {
      sellerProfile = null;
    }
  }

  const sellerName = sellerProfile?.full_name || "Gambia Market seller";
  const sellerAvatarUrl = sellerProfile?.avatar_url || null;
  const sellerJoined =
    typeof sellerProfile?.created_at === "string"
      ? formatDate(sellerProfile.created_at)
      : (typeof listing.created_at === "string"
        ? formatDate(listing.created_at)
        : "Unknown");

  const commentsResult = await supabase
    .from("listing_comments")
    .select(
      "id,user_id,body,created_at,parent_id",
    )
    .eq("listing_id", id)
    .order("created_at", { ascending: true });

  if (commentsResult.error) {
    throw new Error(
      `Unable to load comments: ${commentsResult.error.message}`,
    );
  }

  const rawComments = commentsResult.data ?? [];
  const commentUserIds = Array.from(
    new Set(rawComments.map((c) => c.user_id).filter(Boolean))
  );

  let commentProfileMap = new Map<string, Record<string, unknown>>();
  let commentAdminUserIds = new Set<string>();
  if (commentUserIds.length > 0) {
    try {
      const [{ data: commentProfiles }, { data: adminRoles }] = await Promise.all([
        supabase
          .from("profiles")
          .select("id,full_name,avatar_url,created_at")
          .in("id", commentUserIds),
        supabase
          .from("user_roles")
          .select("user_id")
          .eq("role", "admin")
          .in("user_id", commentUserIds)
      ]);

      if (commentProfiles) {
        for (const p of commentProfiles) {
          commentProfileMap.set(p.id, p);
        }
      }
      if (adminRoles) {
        for (const r of adminRoles) {
          commentAdminUserIds.add(r.user_id);
        }
      }
    } catch {
      // non-blocking
    }
  }

  let currentUserProfile: { full_name?: string | null; avatar_url?: string | null; created_at?: string | null } | null = null;
  let currentUserIsAdmin = false;
  if (user) {
    try {
      const [{ data: prof }, { data: userRoleData }] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name,avatar_url,created_at")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .eq("role", "admin")
          .maybeSingle(),
      ]);
      currentUserProfile = prof;
      currentUserIsAdmin = !!userRoleData;
    } catch {
      currentUserProfile = null;
    }
  }

  const comments: ListingComment[] = rawComments.map(
    (comment) => {
      const author = comment.user_id ? commentProfileMap.get(comment.user_id) : null;
      const isCommentAdmin = comment.user_id ? commentAdminUserIds.has(comment.user_id) : false;
      return {
        id: comment.id,
        user_id: comment.user_id,
        body: comment.body,
        created_at: comment.created_at,
        parent_id: comment.parent_id ?? null,
        author_name:
          typeof author?.full_name === "string" && author.full_name.trim()
            ? author.full_name
            : "Gambia Market member",
        author_avatar_url:
          typeof author?.avatar_url === "string" ? author.avatar_url : null,
        author_role: isCommentAdmin ? "admin" : "user",
        author_is_verified: false,
      };
    },
  );

  const images: string[] = listing.images ?? [];
  const currentUserName =
    typeof currentUserProfile?.full_name === "string" &&
    currentUserProfile.full_name.trim()
      ? currentUserProfile.full_name
      : (typeof user?.user_metadata.full_name === "string" && user.user_metadata.full_name.trim() ? user.user_metadata.full_name : "You");
  const currentUserAvatarUrl = typeof currentUserProfile?.avatar_url === "string" ? currentUserProfile.avatar_url : null;
  const currentUserRole = currentUserIsAdmin ? "admin" : "user";
  const currentUserIsVerified = false;

  return (
    <main className="detail-page">
      <div className="detail-shell">
        <ListingGallery media={images} title={listing.title} />

        <div className="detail-layout">
          <section className="listing-summary">
            {listing.status === "sold" && (
              <p className="sold-banner">This listing has been sold</p>
            )}
            <p className="detail-price">{formatPrice(Number(listing.price_gmd))}</p>
            <h1>{listing.title}</h1>
            <div className="detail-meta">
              <span>{formatCondition(listing.condition)}</span>
              <span>{category?.name ? String(category.name) : "Category"}</span>
              <span>{city?.name ? String(city.name) : "Gambia"}</span>
            </div>
            <time dateTime={listing.created_at}>
              Posted {formatDate(listing.created_at)}
            </time>

            <h2>Description</h2>
            <p className="listing-description">{listing.description}</p>
          </section>

          <aside className="seller-card">
            <h2>Seller</h2>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px", flexWrap: "wrap" }}>
              <UserAvatar
                avatarUrl={sellerProfile?.avatar_url}
                fullName={sellerProfile?.full_name}
                size={48}
              />
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <p style={{ fontWeight: "700", fontSize: "1.05rem", color: "var(--foreground)", margin: 0 }}>
                    {sellerProfile?.full_name || "Gambia Market seller"}
                  </p>
                  {isAdmin && <AdminBadge size="sm" />}
                </div>
                <p style={{ fontSize: "0.82rem", color: "var(--muted)", margin: "2px 0 0" }}>Joined {sellerJoined}</p>
              </div>
            </div>

            <ListingActions
              listingId={listing.id}
              title={listing.title}
              priceFormatted={formatPrice(Number(listing.price_gmd))}
              cityName={city?.name ? String(city.name) : "Gambia"}
              phone={listing.phone}
              isOwner={user?.id === listing.seller_id}
              status={listing.status}
            />

            <ReportListing
              listingId={listing.id}
              currentUserId={user?.id ?? null}
            />
          </aside>
        </div>

        <ListingComments
          listingId={listing.id}
          sellerId={listing.seller_id}
          currentUserId={user?.id ?? null}
          currentUserName={currentUserName}
          currentUserAvatarUrl={currentUserAvatarUrl}
          currentUserRole={currentUserRole}
          currentUserIsVerified={currentUserIsVerified}
          initialComments={comments}
        />
      </div>
    </main>
  );
}

export default function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<main className="page-loading">Loading listing…</main>}>
      <ListingDetailContent params={params} />
    </Suspense>
  );
}

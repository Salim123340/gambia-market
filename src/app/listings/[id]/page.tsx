import Image from "next/image";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import ListingActions from "./ListingActions";
import ListingComments, { type ListingComment } from "./ListingComments";
import ReportListing from "./ReportListing";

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

  const listingResult = await supabase
    .from("listings")
    .select(
      "id,seller_id,title,description,price_gmd,images,phone,condition,status,created_at,category:categories(name),city:cities(name),seller:profiles(id,full_name,is_verified,created_at)",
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
  const category = getRelation(listing.category);
  const city = getRelation(listing.city);
  const seller = getRelation(listing.seller);
  const sellerName =
    typeof seller?.full_name === "string" && seller.full_name.trim()
      ? seller.full_name
      : "Gambia Market seller";
  const sellerJoined =
    typeof seller?.created_at === "string"
      ? formatDate(seller.created_at)
      : "Unknown";
  const isVerified = Boolean(seller?.is_verified);

  const commentsResult = await supabase
    .from("listing_comments")
    .select(
      "id,user_id,body,created_at,author:profiles(full_name)",
    )
    .eq("listing_id", id)
    .order("created_at", { ascending: false });

  if (commentsResult.error) {
    throw new Error(
      `Unable to load comments: ${commentsResult.error.message}`,
    );
  }

  const comments: ListingComment[] = (commentsResult.data ?? []).map(
    (comment) => {
      const author = getRelation(comment.author);
      return {
        id: comment.id,
        user_id: comment.user_id,
        body: comment.body,
        created_at: comment.created_at,
        author_name:
          typeof author?.full_name === "string" && author.full_name.trim()
            ? author.full_name
            : "Gambia Market member",
      };
    },
  );

  const images: string[] = listing.images ?? [];
  const currentUserName =
    typeof user?.user_metadata.full_name === "string" &&
    user.user_metadata.full_name.trim()
      ? user.user_metadata.full_name
      : "You";

  return (
    <main className="detail-page">
      <div className="detail-shell">
        <section className="detail-gallery" aria-label="Listing photos">
          {images.length ? (
            images.map((image, index) => (
              <Image
                key={image}
                src={image}
                alt={`${listing.title} photo ${index + 1}`}
                width={1600}
                height={1200}
              />
            ))
          ) : (
            <div className="detail-no-image">No photos provided</div>
          )}
        </section>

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
            <div className="seller-name">
              <strong>{sellerName}</strong>
              {isVerified && (
                <span className="trusted-badge">Trusted Seller</span>
              )}
            </div>
            <p>Joined {sellerJoined}</p>

            <ListingActions
              listingId={listing.id}
              title={listing.title}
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
          currentUserId={user?.id ?? null}
          currentUserName={currentUserName}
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

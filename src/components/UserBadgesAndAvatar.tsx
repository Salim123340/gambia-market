import type { ReactNode } from "react";

type BadgeProps = {
  role?: string | null;
  isVerified?: boolean | null;
  size?: "sm" | "md" | "lg";
};

export function AdminBadge({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const px = size === "sm" ? "2px 6px" : size === "lg" ? "6px 12px" : "4px 8px";
  const fontSize = size === "sm" ? "0.7rem" : size === "lg" ? "0.9rem" : "0.78rem";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        background: "#0284c7",
        color: "#ffffff",
        padding: px,
        borderRadius: "999px",
        fontSize,
        fontWeight: 800,
        letterSpacing: "0.02em",
        boxShadow: "0 1px 2px rgba(2, 132, 199, 0.2)",
        flexShrink: 0,
      }}
      title="Official Administrator"
    >
      <svg
        width={size === "sm" ? "12" : size === "lg" ? "16" : "14"}
        height={size === "sm" ? "12" : size === "lg" ? "16" : "14"}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 2l9 4v6c0 5.25-3.75 10.15-9 11.25C5.75 22.15 2 17.25 2 12V6l9-4z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
      Admin
    </span>
  );
}

export function VerifiedSellerBadge({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const px = size === "sm" ? "2px 6px" : size === "lg" ? "6px 12px" : "4px 8px";
  const fontSize = size === "sm" ? "0.7rem" : size === "lg" ? "0.9rem" : "0.78rem";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        background: "#16a34a",
        color: "#ffffff",
        padding: px,
        borderRadius: "999px",
        fontSize,
        fontWeight: 800,
        letterSpacing: "0.02em",
        boxShadow: "0 1px 2px rgba(22, 163, 74, 0.2)",
        flexShrink: 0,
      }}
      title="Verified Trusted Seller in The Gambia"
    >
      <svg
        width={size === "sm" ? "12" : size === "lg" ? "16" : "14"}
        height={size === "sm" ? "12" : size === "lg" ? "16" : "14"}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <path d="M22 4L12 14.01l-3-3" />
      </svg>
      Verified Seller
    </span>
  );
}

type UserAvatarProps = {
  avatarUrl?: string | null;
  fullName?: string | null;
  size?: number; // width & height in px
  className?: string;
};

export function UserAvatar({
  avatarUrl,
  fullName,
  size = 40,
  className = "",
}: UserAvatarProps) {
  const initials =
    fullName && fullName.trim()
      ? fullName
          .split(" ")
          .map((n) => n[0])
          .join("")
          .toUpperCase()
          .slice(0, 2)
      : "GM";

  if (avatarUrl && avatarUrl.trim() !== "") {
    return (
      <img
        src={avatarUrl}
        alt={fullName ? `${fullName}'s avatar` : "User avatar"}
        width={size}
        height={size}
        className={className}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: "50%",
          objectFit: "cover",
          border: "2px solid var(--surface-border, #e2e8f0)",
          flexShrink: 0,
          background: "var(--surface-soft, #f1f5f9)",
        }}
      />
    );
  }

  return (
    <div
      className={className}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: "50%",
        background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
        color: "#ffffff",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: `${Math.max(11, Math.round(size * 0.38))}px`,
        fontWeight: 800,
        letterSpacing: "0.02em",
        border: "2px solid var(--surface-border, #e2e8f0)",
        flexShrink: 0,
        userSelect: "none",
      }}
      title={fullName ?? "Gambia Market Member"}
    >
      {initials}
    </div>
  );
}

type UserIdentityProps = {
  fullName?: string | null;
  avatarUrl?: string | null;
  role?: string | null;
  isVerified?: boolean | null;
  size?: number; // avatar size
  badgeSize?: "sm" | "md" | "lg";
  showBadges?: boolean;
  layout?: "row" | "column";
  nameWeight?: string;
  nameSize?: string;
  className?: string;
};

export function UserIdentity({
  fullName,
  avatarUrl,
  role,
  isVerified,
  size = 36,
  badgeSize = "sm",
  showBadges = true,
  layout = "row",
  nameWeight = "700",
  nameSize = "0.9rem",
  className = "",
}: UserIdentityProps) {
  const displayName =
    fullName && fullName.trim() ? fullName : "Gambia Market Member";
  const isAdmin = role === "admin";
  const verified = Boolean(isVerified);

  return (
    <div
      className={className}
      style={{
        display: "inline-flex",
        flexDirection: layout === "column" ? "column" : "row",
        alignItems: layout === "column" ? "flex-start" : "center",
        gap: layout === "column" ? "6px" : "10px",
        flexWrap: "wrap",
      }}
    >
      <UserAvatar avatarUrl={avatarUrl} fullName={displayName} size={size} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            fontSize: nameSize,
            fontWeight: nameWeight,
            color: "var(--foreground)",
          }}
        >
          {displayName}
        </span>
        {showBadges && isAdmin && <AdminBadge size={badgeSize} />}
        {showBadges && verified && <VerifiedSellerBadge size={badgeSize} />}
      </div>
    </div>
  );
}


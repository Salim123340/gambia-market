import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  createClient,
  isAuthSessionMissingError,
} from "@/lib/supabase/server";
import ProfileForm from "./ProfileForm";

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

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name,phone,locale,status,is_verified,created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(`Unable to load your profile: ${profileError.message}`);
  }

  const locale =
    profile?.locale === "ar" || profile?.locale === "en"
      ? profile.locale
      : "en";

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

        <ProfileForm
          userId={user.id}
          initialFullName={profile?.full_name ?? ""}
          initialLocale={locale}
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

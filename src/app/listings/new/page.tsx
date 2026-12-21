import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  createClient,
  isAuthSessionMissingError,
} from "@/lib/supabase/server";
import ListingForm, {
  type ListingCategory,
  type ListingCity,
} from "./ListingForm";

async function NewListingContent() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && !isAuthSessionMissingError(authError)) {
    throw new Error(`Unable to verify your session: ${authError.message}`);
  }
  if (!user) {
    redirect("/login?next=/listings/new");
  }

  const [categoriesResult, citiesResult] = await Promise.all([
    supabase
      .from("categories")
      .select("id,name")
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("cities")
      .select("id,name")
      .eq("is_active", true)
      .order("name"),
  ]);

  if (categoriesResult.error) {
    throw new Error(
      `Unable to load categories: ${categoriesResult.error.message}`,
    );
  }

  if (citiesResult.error) {
    throw new Error(`Unable to load cities: ${citiesResult.error.message}`);
  }

  const categories: ListingCategory[] = categoriesResult.data ?? [];
  const cities: ListingCity[] = citiesResult.data ?? [];

  return (
    <main className="form-page">
      <section className="form-shell">
        <div className="form-heading">
          <p className="eyebrow">Sell on Gambia Market</p>
          <h1>Post a listing</h1>
          <p>Add clear details and photos so buyers can understand your item.</p>
        </div>
        <ListingForm categories={categories} cities={cities} />
      </section>
    </main>
  );
}

export default function NewListingPage() {
  return (
    <Suspense fallback={<main className="page-loading">Loading…</main>}>
      <NewListingContent />
    </Suspense>
  );
}

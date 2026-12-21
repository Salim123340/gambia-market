import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient({ allowCookieWrite: true });
  const { error } = await supabase.auth.signOut();
  const origin = new URL(request.url).origin;

  if (error) {
    return NextResponse.redirect(
      `${origin}/login?error=sign_out_failed`,
    );
  }

  return NextResponse.redirect(`${origin}/login`);
}

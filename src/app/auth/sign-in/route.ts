import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

function safeNextPath(value: string) {
  return value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\")
    ? value
    : "/";
}

function normalizeGambianPhone(value: string) {
  const normalized = value.replace(/[\s()-]/g, "").trim();

  if (/^\+220[0-9]{7,9}$/.test(normalized)) {
    return normalized;
  }

  if (/^220[0-9]{7,9}$/.test(normalized)) {
    return `+${normalized}`;
  }

  if (/^[0-9]{7,9}$/.test(normalized)) {
    return `+220${normalized}`;
  }

  return null;
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const action = String(formData.get("action") ?? "send-otp");
  const phoneInput = String(formData.get("phone") ?? "");
  const phone = normalizeGambianPhone(phoneInput);
  const next = safeNextPath(String(formData.get("next") ?? "/"));
  const origin = new URL(request.url).origin;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Supabase environment variables are missing.");
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options);
        });
      },
    },
  });

  if (!phone) {
    return NextResponse.redirect(
      `${origin}/login?error=invalid_phone&phone=${encodeURIComponent(phoneInput)}`,
    );
  }

  if (action === "send-otp") {
    const { error } = await supabase.auth.signInWithOtp({ phone });

    if (error) {
      console.error(error.message);
      return NextResponse.redirect(
        `${origin}/login?error=otp_failed&message=${encodeURIComponent(error.message)}&phone=${encodeURIComponent(phone)}&next=${encodeURIComponent(next)}`,
      );
    }

    return NextResponse.redirect(
      `${origin}/login?step=verify&phone=${encodeURIComponent(phone)}&next=${encodeURIComponent(next)}`,
    );
  }

  const token = String(formData.get("token") ?? "");
  const { error } = await supabase.auth.verifyOtp({
    phone,
    token,
    type: "sms",
  });

  if (error) {
    return NextResponse.redirect(
      `${origin}/login?step=verify&phone=${encodeURIComponent(phone)}&next=${encodeURIComponent(next)}&error=verify_failed`,
    );
  }

  return NextResponse.redirect(new URL(next, origin));
}

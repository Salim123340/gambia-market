import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(value: string) {
  return value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\")
    ? value
    : "/";
}

function normalizeGambianPhone(value: string) {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");

  if (/^\+220[0-9]{7}$/.test(trimmed)) {
    return trimmed;
  }

  if (/^220[0-9]{7}$/.test(digits)) {
    return `+${digits}`;
  }

  if (/^[0-9]{7}$/.test(digits)) {
    return `+220${digits}`;
  }

  return null;
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const action = String(formData.get("action") ?? "send-otp");
  const phone = normalizeGambianPhone(
    String(formData.get("phone") ?? ""),
  );
  const next = safeNextPath(String(formData.get("next") ?? "/"));
  const origin = new URL(request.url).origin;
  const supabase = await createClient({ allowCookieWrite: true });

  if (!phone) {
    return NextResponse.redirect(
      `${origin}/login?error=invalid_phone`,
    );
  }

  if (action === "send-otp") {
    const { error } = await supabase.auth.signInWithOtp({ phone });

    if (error) {
      return NextResponse.redirect(
        `${origin}/login?error=otp_failed`,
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

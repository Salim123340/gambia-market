import { Suspense } from "react";

type LoginSearchParams = {
  error?: string;
  message?: string;
  phone?: string;
  step?: string;
  next?: string;
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  return (
    <Suspense fallback={<main className="min-h-screen" />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const params = await searchParams;
  const errorMessages: Record<string, string> = {
    invalid_phone: "Enter a valid Gambian phone number beginning with +220.",
    otp_failed: "We could not send the verification code. Please try again.",
    verify_failed: "The verification code is invalid or expired.",
    sign_out_failed: "We could not sign you out. Please try again.",
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-6">
      <section className="w-full rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Gambia Market</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Sign in or create an account with your Gambian phone number.
        </p>

        {params.error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {params.error === "otp_failed" && params.message
              ? params.message
              : errorMessages[params.error] ??
                "Authentication failed. Please try again."}
          </p>
        )}

        {params.step === "verify" ? (
          <form action="/auth/sign-in" method="post" className="mt-6 space-y-4">
            <label className="block text-sm font-medium">
              Gambian phone number
              <input
                name="phone"
                type="tel"
                value={params.phone ?? ""}
                readOnly
                className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2"
              />
            </label>
            <input name="next" type="hidden" value={params.next ?? "/"} />
            <label className="block text-sm font-medium">
              Verification code
              <input
                name="token"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                pattern="[0-9]{6}"
                className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2"
              />
            </label>
            <button
              name="action"
              value="verify-otp"
              className="rounded-lg bg-zinc-950 px-4 py-2 text-white"
            >
              Verify and continue
            </button>
          </form>
        ) : (
          <form action="/auth/sign-in" method="post" className="mt-6 space-y-4">
            <input name="next" type="hidden" value={params.next ?? "/"} />
            <label className="block text-sm font-medium">
              Gambian phone number
              <input
                name="phone"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                placeholder="+220 87xxxxxxx"
                defaultValue={params.phone ?? ""}
                className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2"
              />
            </label>
            <button
              name="action"
              value="send-otp"
              className="rounded-lg bg-zinc-950 px-4 py-2 text-white"
            >
              Send verification code
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

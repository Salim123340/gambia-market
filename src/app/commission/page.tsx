import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import CommissionForm, { type PaymentDetails } from "./CommissionForm";

function getPaymentDetail(value: string | undefined) {
  return value?.trim() || "Not configured for this deployment.";
}

async function CommissionContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const paymentDetails: PaymentDetails = {
    wave: getPaymentDetail(process.env.PAYMENT_WAVE_NUMBER),
    qmoney: getPaymentDetail(process.env.PAYMENT_QMONEY_NUMBER),
    bankName: getPaymentDetail(process.env.PAYMENT_BANK_NAME),
    bankAccountName: getPaymentDetail(process.env.PAYMENT_BANK_ACCOUNT_NAME),
    bankAccountNumber: getPaymentDetail(
      process.env.PAYMENT_BANK_ACCOUNT_NUMBER,
    ),
  };

  return (
    <main className="commission-page">
      <section className="commission-heading">
        <p className="eyebrow">Seller commission</p>
        <h1>Calculate and submit your payment</h1>
        <p>
          The default commission is 1.5% of the completed sale price. Upload
          proof after paying using one of the local methods below.
        </p>
      </section>

      <CommissionForm
        isAuthenticated={Boolean(user)}
        paymentDetails={paymentDetails}
      />
    </main>
  );
}

export default function CommissionPage() {
  return (
    <Suspense fallback={<main className="page-loading">Loading…</main>}>
      <CommissionContent />
    </Suspense>
  );
}

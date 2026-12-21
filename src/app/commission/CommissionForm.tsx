"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type CommissionFormProps = {
  isAuthenticated: boolean;
  paymentDetails: PaymentDetails;
};

export type PaymentDetails = {
  wave: string;
  qmoney: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function formatGmd(amount: number) {
  return `GMD ${amount.toLocaleString("en-GM", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function CommissionForm({
  isAuthenticated,
  paymentDetails,
}: CommissionFormProps) {
  const [salePrice, setSalePrice] = useState("10000");
  const [commissionRate, setCommissionRate] = useState("1.5");
  const [amountPaid, setAmountPaid] = useState("150");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const calculatedCommission =
    (Number(salePrice || 0) * Number(commissionRate || 0)) / 100;

  function updateSalePrice(value: string) {
    setSalePrice(value);
    setAmountPaid(
      ((Number(value || 0) * Number(commissionRate || 0)) / 100).toFixed(2),
    );
  }

  function updateCommissionRate(value: string) {
    setCommissionRate(value);
    setAmountPaid(
      ((Number(salePrice || 0) * Number(value || 0)) / 100).toFixed(2),
    );
  }

  async function submitReceipt(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const supabase = createClient();
    let uploadedPath = "";

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Please sign in to submit a receipt.");
      if (!receiptFile) throw new Error("Choose a receipt screenshot.");
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(receiptFile.type)
      ) {
        throw new Error("The receipt must be a JPEG, PNG, or WebP image.");
      }
      if (receiptFile.size > 5 * 1024 * 1024) {
        throw new Error("The receipt screenshot must be 5 MB or smaller.");
      }

      const extension = receiptFile.name.split(".").pop() ?? "jpg";
      uploadedPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("commission-receipts")
        .upload(uploadedPath, receiptFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: receiptFile.type,
        });

      if (uploadError) throw uploadError;

      const { error: insertError } = await supabase
        .from("commission_receipts")
        .insert({
          seller_id: user.id,
          listing_reference: String(
            formData.get("listing_reference") ?? "",
          ).trim(),
          amount_gmd: Number(amountPaid),
          payment_method: String(formData.get("payment_method") ?? ""),
          receipt_path: uploadedPath,
        });

      if (insertError) throw insertError;

      form.reset();
      setReceiptFile(null);
      setSuccess(
        "Receipt submitted. An admin will verify it before approval.",
      );
    } catch (caught) {
      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from("commission-receipts")
          .remove([uploadedPath]);
        if (cleanupError) {
          setError(
            `${getErrorMessage(caught)} The uploaded receipt could not be removed.`,
          );
          setSubmitting(false);
          return;
        }
      }
      setError(getErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="commission-grid">
      <section className="calculator-card">
        <p className="eyebrow">Commission calculator</p>
        <h2>Estimate your commission</h2>
        <label>
          <span>Sale price (GMD)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={salePrice}
            onChange={(event) => updateSalePrice(event.target.value)}
          />
        </label>
        <label>
          <span>Commission rate (%)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={commissionRate}
            onChange={(event) => updateCommissionRate(event.target.value)}
          />
        </label>
        <div className="commission-result">
          <span>Commission due</span>
          <strong>{formatGmd(calculatedCommission)}</strong>
        </div>
      </section>

      <section className="payment-card">
        <p className="eyebrow">Payment instructions</p>
        <h2>Choose a local payment method</h2>
        <div className="payment-methods">
          <div>
            <strong>Wave</strong>
            <p>{paymentDetails.wave}</p>
          </div>
          <div>
            <strong>QMoney</strong>
            <p>{paymentDetails.qmoney}</p>
          </div>
          <div>
            <strong>Bank Transfer</strong>
            <p>{paymentDetails.bankName}</p>
            <p>{paymentDetails.bankAccountName}</p>
            <p>{paymentDetails.bankAccountNumber}</p>
          </div>
        </div>
      </section>

      <section className="receipt-card">
        <p className="eyebrow">Payment proof</p>
        <h2>Submit your receipt</h2>

        {!isAuthenticated ? (
          <p className="sign-in-prompt">
            <Link href="/login?next=/commission">Sign in</Link> to submit a
            commission receipt.
          </p>
        ) : (
          <form className="receipt-form" onSubmit={submitReceipt}>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            {success && (
              <p role="status" className="form-success">
                {success}
              </p>
            )}

            <label>
              <span>Listing reference</span>
              <input
                name="listing_reference"
                required
                maxLength={120}
                placeholder="Listing ID or title"
              />
            </label>

            <label>
              <span>Amount paid (GMD)</span>
              <input
                name="amount_paid"
                type="number"
                min="0.01"
                step="0.01"
                required
                value={amountPaid}
                onChange={(event) => setAmountPaid(event.target.value)}
              />
            </label>

            <label>
              <span>Payment method</span>
              <select name="payment_method" required>
                <option value="">Choose a method</option>
                <option value="Wave">Wave</option>
                <option value="QMoney">QMoney</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </label>

            <label>
              <span>Receipt screenshot</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
                onChange={(event) =>
                  setReceiptFile(event.target.files?.[0] ?? null)
                }
              />
            </label>

            <button type="submit" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit receipt"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

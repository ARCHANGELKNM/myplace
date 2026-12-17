"use client";

import { useState } from "react";

const PAYFAST_SANDBOX_URL = "https://sandbox.payfast.co.za/eng/process";
const PAYFAST_LIVE_URL = "https://www.payfast.co.za/eng/process";

function getPayFastUrl(sandbox) {
  return sandbox ? PAYFAST_SANDBOX_URL : PAYFAST_LIVE_URL;
}

export default function PayFastButton({
  amount,
  itemName,
  itemDescription,
  merchantId: merchantIdProp,
  merchantKey: merchantKeyProp,
  sandbox = true,
  onSuccess,
  onCancel,
}) {
  const [status, setStatus] = useState("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const merchantId = merchantIdProp || process.env.NEXT_PUBLIC_PAYFAST_MERCHANT_ID;
  const merchantKey = merchantKeyProp || process.env.NEXT_PUBLIC_PAYFAST_MERCHANT_KEY;
  const isSandbox = sandbox && process.env.NEXT_PUBLIC_PAYFAST_SANDBOX !== "false";

  if (!merchantId || !merchantKey) {
    return (
      <button
        disabled
        className="mt-8 inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-500 hover:bg-slate-50"
      >
        PayFast not configured
      </button>
    );
  }

  function submitPayment() {
    setStatus("submitting");
    setErrorMessage("");

    const form = document.createElement("form");
    form.method = "POST";
    form.action = getPayFastUrl(isSandbox);
    form.target = "_blank";

    const fields = {
      merchant_id: merchantId,
      merchant_key: merchantKey,
      amount: amount.toFixed(2),
      currency: "ZAR",
      item_name: itemName,
      item_description: itemDescription || itemName,
      return_url: `${typeof window !== "undefined" ? window.location.origin : ""}/payment/success`,
      cancel_url: `${typeof window !== "undefined" ? window.location.origin : ""}/payment/cancel`,
      notify_url: `${typeof window !== "undefined" ? window.location.origin : ""}/api/payfast/notify`,
      m_payment_id: `sub-${Date.now()}`,
      name_first: "Customer",
      name_last: "User",
      email_address: "customer@example.com",
      custom_str1: itemName,
    };

    Object.entries(fields).forEach(([name, value]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.appendChild(input);
    });

    document.body.appendChild(form);

    const handleMessage = (event) => {
      if (event.source !== window) return;
      if (event.data === "payfast:success") {
        setStatus("idle");
        onSuccess && onSuccess();
      } else if (event.data === "payfast:cancel") {
        setStatus("idle");
        onCancel && onCancel();
      }
    };
    window.addEventListener("message", handleMessage);

    form.submit();
    document.body.removeChild(form);

    setTimeout(() => {
      window.removeEventListener("message", handleMessage);
      setStatus("idle");
    }, 15000);
  }

  return (
    <>
      <button
        type="button"
        onClick={submitPayment}
        disabled={status === "submitting"}
        className={`mt-8 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-colors ${
          status === "submitting"
            ? "bg-slate-200 text-slate-500 cursor-not-allowed"
            : "bg-indigo-600 text-white hover:bg-indigo-700"
        }`}
      >
        {status === "submitting" ? "Redirecting…" : `Pay R${amount.toFixed(2)} via PayFast`}
      </button>
      {status === "error" && errorMessage && (
        <p className="mt-2 text-sm text-red-600">{errorMessage}</p>
      )}
      <p className="mt-2 text-xs text-slate-500">
        {isSandbox ? "Sandbox mode" : "Live mode"} &bull; PayFast
      </p>
    </>
  );
}

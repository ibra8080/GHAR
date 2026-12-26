"use client";

import type { ReactNode } from "react";
import { PayPalButtons, usePayPalScriptReducer } from "@paypal/react-paypal-js";

// Every PayPal payment carries our own donation id (custom_id).
// PayPal returns it in the webhook, so exactly this donation gets confirmed.
type CommonProps = {
  saveDonation: () => Promise<string | null>;
  onPaid: () => void;
  onError: () => void;
};

async function requireDonationId(saveDonation: CommonProps["saveDonation"]) {
  const id = await saveDonation();
  if (!id) throw new Error("The donation could not be saved");
  return id;
}

export function PayPalOnce({
  amount,
  preferRedirect,
  redirectButton,
  saveDonation,
  onPaid,
  onError,
}: CommonProps & { amount: number; preferRedirect: boolean; redirectButton: ReactNode }) {
  const [{ isRejected }] = usePayPalScriptReducer();
  if (preferRedirect || isRejected) return redirectButton;

  return (
    <PayPalButtons
      style={{ layout: "vertical", color: "blue", shape: "rect" }}
      forceReRender={[amount]}
      createOrder={async (_data, actions) => {
        const donationId = await requireDonationId(saveDonation);
        return actions.order.create({
          intent: "CAPTURE",
          purchase_units: [
            {
              custom_id: donationId,
              description: "Spende / Donation - GHAR",
              amount: { currency_code: "EUR", value: amount.toFixed(2) },
            },
          ],
          application_context: { shipping_preference: "NO_SHIPPING" },
        });
      }}
      onApprove={async (_data, actions) => {
        const order = await actions.order!.capture();
        const capture = order.purchase_units?.[0]?.payments?.captures?.[0];
        if (capture && ["DECLINED", "FAILED"].includes(capture.status ?? "")) return actions.restart();
        onPaid();
      }}
      onError={onError}
    />
  );
}

export function PayPalMonthly({ planId, saveDonation, onPaid, onError }: CommonProps & { planId: string }) {
  return (
    <PayPalButtons
      style={{ layout: "vertical", color: "blue", shape: "rect" }}
      forceReRender={[planId]}
      createSubscription={async (_data, actions) => {
        const donationId = await requireDonationId(saveDonation);
        return actions.subscription.create({
          plan_id: planId,
          custom_id: donationId,
        });
      }}
      onApprove={async () => onPaid()}
      onError={onError}
    />
  );
}

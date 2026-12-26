import { isUuid } from "@/lib/formInput";

// What a PayPal webhook event tells us about one donation.
// donorId is the donation's own id: the donate form sends it to PayPal and PayPal returns it.
// There is no matching by amount, name or time: without an id the donation is confirmed by hand.
export type PayPalPayment = {
  donorId: string | null;
  subscriptionId: string | null;
  transactionId: string | null;
  amount: number | null;
  currency: string | null;
};

type PayPalAmount = { value?: string; total?: string; currency_code?: string; currency?: string };
export type PayPalEvent = {
  event_type?: string;
  resource?: {
    id?: string;
    custom_id?: string;
    custom?: string;
    billing_agreement_id?: string;
    amount?: PayPalAmount;
    billing_info?: { last_payment?: { amount?: PayPalAmount } };
  };
};

const toCents = (value: unknown) => Math.round(Number(value) * 100);

export function readPayPalEvent(event: PayPalEvent): PayPalPayment | null {
  const resource = event.resource;
  if (!resource) return null;

  const customId = resource.custom_id || resource.custom;
  const donorId = isUuid(customId) ? customId : null;

  let money: PayPalAmount | undefined;
  let subscriptionId: string | null = null;
  let transactionId: string | null = null;

  switch (event.event_type) {
    case "PAYMENT.CAPTURE.COMPLETED":
    case "PAYMENT.SALE.COMPLETED":
      money = resource.amount;
      transactionId = resource.id ?? null;
      subscriptionId = resource.billing_agreement_id ?? null;
      break;
    case "BILLING.SUBSCRIPTION.ACTIVATED":
      // An active subscription is not a payment: it only counts once PayPal reports the first one.
      money = resource.billing_info?.last_payment?.amount;
      subscriptionId = resource.id ?? null;
      break;
    default:
      return null;
  }

  const value = money?.value ?? money?.total;
  return {
    donorId,
    subscriptionId,
    transactionId,
    amount: value === undefined ? null : Number(value),
    currency: money?.currency_code ?? money?.currency ?? null,
  };
}

export function paymentMatches(payment: PayPalPayment, donorAmount: unknown): boolean {
  return (
    payment.amount !== null &&
    payment.amount > 0 &&
    payment.currency === "EUR" &&
    toCents(payment.amount) === toCents(donorAmount)
  );
}

// The refund rules, in one place. Used by the backend to move money and by the
// app to show the client what they would get back before they cancel.
//
// - Client cancels at the full-refund tier (default 48+ hours ahead): everything
//   they paid comes back, platform fee included. Wondar absorbs the fees.
// - Client cancels at a partial or no-refund tier: the tier's share of the
//   booking fee comes back and the platform fee is kept. The creative gives
//   back the same share of what they received, and Wondar gives up the same
//   share of its creative fee.
// - Creative cancels: the client gets everything back, platform fee included.
//   The creative returns what they received. Wondar absorbs the rest (its own
//   fees); the creative's penalty is a strike, not money.
// - A paid remaining balance is always refunded in full.

export interface RefundTier {
  hoursBeforeAppointment: number;
  refundPercent: number;
  label?: string;
}

// Used only when the admin setting `cancellation_policy` is missing or broken.
// The real tiers are set in the admin under Settings > Bookings.
export const DEFAULT_REFUND_TIERS: RefundTier[] = [
  { hoursBeforeAppointment: 48, refundPercent: 100 },
  { hoursBeforeAppointment: 12, refundPercent: 50 },
  { hoursBeforeAppointment: 0, refundPercent: 0 },
];

export type CancelledBy = "CLIENT" | "CREATIVE";

/** Tiers from admin settings, or the defaults when missing or malformed. */
export function readRefundTiers(value: unknown): RefundTier[] {
  const tiers = (value as { tiers?: unknown } | null | undefined)?.tiers;
  if (!Array.isArray(tiers) || tiers.length === 0) return DEFAULT_REFUND_TIERS;
  const valid = tiers.every(
    (t: Partial<RefundTier>) =>
      typeof t?.hoursBeforeAppointment === "number" &&
      typeof t?.refundPercent === "number" &&
      t.refundPercent >= 0 &&
      t.refundPercent <= 100,
  );
  return valid ? (tiers as RefundTier[]) : DEFAULT_REFUND_TIERS;
}

/** A reason the tiers can't be saved, or null when they are fine. */
export function validateRefundTiers(value: unknown): string | null {
  const tiers = (value as { tiers?: unknown } | null | undefined)?.tiers;
  if (!Array.isArray(tiers) || tiers.length === 0) {
    return "Add at least one refund tier.";
  }
  const list = tiers as Partial<RefundTier>[];
  for (const t of list) {
    if (
      typeof t.hoursBeforeAppointment !== "number" ||
      typeof t.refundPercent !== "number" ||
      t.hoursBeforeAppointment < 0 ||
      t.refundPercent < 0 ||
      t.refundPercent > 100
    ) {
      return "Each tier needs hours (0 or more) and a refund between 0 and 100.";
    }
  }
  const hours = list.map((t) => t.hoursBeforeAppointment as number);
  if (new Set(hours).size !== hours.length) {
    return "Two tiers can't start at the same number of hours.";
  }
  if (!hours.includes(0)) {
    return "Include a tier for 0 hours so every cancellation has a rule.";
  }
  const byHours = [...list].sort(
    (a, b) =>
      (b.hoursBeforeAppointment as number) -
      (a.hoursBeforeAppointment as number),
  );
  for (let i = 1; i < byHours.length; i++) {
    if ((byHours[i].refundPercent as number) > (byHours[i - 1].refundPercent as number)) {
      return "Closer to the appointment can't refund more than earlier.";
    }
  }
  return null;
}

/** Percent of the booking fee refunded when this long remains. */
export function refundPercentFor(
  hoursUntilStart: number,
  tiers: RefundTier[],
): number {
  const match = [...tiers]
    .sort((a, b) => b.hoursBeforeAppointment - a.hoursBeforeAppointment)
    .find((t) => hoursUntilStart >= t.hoursBeforeAppointment);
  return match?.refundPercent ?? 0;
}

export interface PaidAmounts {
  /** What the client paid on this charge, in cents */
  totalCharged: number;
  /** What was transferred to the creative from it */
  creativeEarnings: number;
  /** Already refunded to the client earlier */
  alreadyRefunded: number;
  /** Already taken back from (or owed by) the creative earlier */
  alreadyReturned: number;
}

export interface RefundShare {
  clientRefund: number;
  /** What the creative must give back */
  creativeReturn: number;
}

const NOTHING: RefundShare = { clientRefund: 0, creativeReturn: 0 };

const clamp = (value: number, max: number) =>
  Math.max(0, Math.min(value, max));

function limit(share: RefundShare, paid: PaidAmounts): RefundShare {
  const clientRefund = clamp(
    share.clientRefund,
    paid.totalCharged - paid.alreadyRefunded,
  );
  return {
    clientRefund,
    creativeReturn: Math.max(0, share.creativeReturn - paid.alreadyReturned),
  };
}

/** The booking-fee charge. `platformFee` is the part that is never refunded. */
export function upfrontRefund(
  paid: PaidAmounts,
  platformFee: number,
  cancelledBy: CancelledBy,
  tierPercent: number,
): RefundShare {
  const refundable = Math.max(0, paid.totalCharged - platformFee);

  if (cancelledBy === "CREATIVE") {
    return limit(
      {
        clientRefund: paid.totalCharged,
        creativeReturn: paid.creativeEarnings,
      },
      paid,
    );
  }

  // The full-refund tier gives everything back, platform fee included
  if (tierPercent >= 100) {
    return limit(
      {
        clientRefund: paid.totalCharged,
        creativeReturn: paid.creativeEarnings,
      },
      paid,
    );
  }

  const share = tierPercent / 100;
  return limit(
    {
      clientRefund: Math.round(refundable * share),
      creativeReturn: Math.round(paid.creativeEarnings * share),
    },
    paid,
  );
}

/** The remaining-balance charge: the service never happened, so all of it. */
export function balanceRefund(paid: PaidAmounts | null): RefundShare {
  if (!paid) return NOTHING;
  return limit(
    {
      clientRefund: paid.totalCharged,
      creativeReturn: paid.creativeEarnings,
    },
    paid,
  );
}

/**
 * Admin refunds (disputes): the creative gives back the same proportion of
 * their share as the client gets of the refundable amount.
 */
export function proportionalReturn(
  refundAmount: number,
  paid: Pick<PaidAmounts, "totalCharged" | "creativeEarnings">,
  platformFee: number,
): number {
  const refundable = Math.max(0, paid.totalCharged - platformFee);
  if (refundable === 0) return 0;
  return clamp(
    Math.round((refundAmount / refundable) * paid.creativeEarnings),
    paid.creativeEarnings,
  );
}

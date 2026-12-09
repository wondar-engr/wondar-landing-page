import type { Doc } from "../_generated/dataModel";

/** Charges that took money, including ones refunded later. */
export const tookMoney = (t: Pick<Doc<"transactions">, "status">) =>
    t.status === "SUCCEEDED" ||
    t.status === "PARTIALLY_REFUNDED" ||
    t.status === "REFUNDED";

/** What the creative keeps from a charge, after anything given back or owed. */
export const netEarnings = (
    t: Pick<Doc<"transactions">, "creativeEarnings" | "creativeReturned">,
) => t.creativeEarnings - (t.creativeReturned ?? 0);

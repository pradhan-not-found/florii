/** The currency for each way of paying. Sponsors choose their own amount. */
export const SPONSOR_PRICES = {
  card: { currency: "USD" },  // cards from anywhere
  upi: { currency: "INR" },   // UPI in India
} as const;

/** The least a sponsorship can be: the gateway's own minimum, $1 or ₹1. Any amount above it is accepted. */
export const SPONSOR_MIN = { card: 100, upi: 100 } as const;

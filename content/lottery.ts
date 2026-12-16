/**
 * LUCKY DRAW
 * ---------------------------------------------------------------------------
 * Members enter at /lottery (the QR code at the hall points there), the big
 * screen shows /draw, and the committee draws from /admin/lottery on a phone.
 * Prizes are drawn 3rd, then 2nd, then 1st; nobody can win twice.
 * Entries close as soon as the first prize is drawn.
 */

export const lottery = {
  title: "National Day Lucky Draw",
  occasion: "National Day of Bhutan · 17 December 2026",
  // Drawn in this order.
  places: [3, 2, 1] as const,
  prizeName: { 1: "1st prize", 2: "2nd prize", 3: "3rd prize" } as Record<number, string>,
};

// (2.6.5) The Cash Shop: looks and conveniences, never power. Ko Ko, 19 Dec 2026: "we can make a cash shop with the
// character customization token temporarily listed as free".
//
// Nothing here is sold yet. A `free` entry is claimed with the `cashClaim` command (world.js), one at a time: a hero
// holding one gets no second, so nobody stockpiles while it costs nothing. Real prices, a currency and any payment are
// Ko Ko's decisions, and none of this goes into a chance system (no paid boxes, no random rewards).
export const CASH_SHOP = [
  {
    id: 'appearanceVoucher', // consumables.js USE
    free: true,
    blurb: 'Change this hero’s hair, face, body or colours once. Only a confirmed change uses it.',
  },
];
export const cashItem = (id) => CASH_SHOP.find((x) => x.id === id) || null;

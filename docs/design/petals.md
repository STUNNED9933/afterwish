# Moonpetals: the premium currency (2.71.0)

Ko Ko, 27 December 2026: "i want to add premium currency into the game", and "add rewards for players who find bugs".

## Built and live

- One wallet per account, on the server only (`game-server/accounts.mjs`: `petals`). Earned and bought petals are kept apart, and earned ones are spent first, so a refund can be worked out.
- Petals buy looks at a printed price, owned by the account for good. To begin with: four damage skins (300, 300, 300, 600). What was free is still free.
- The only source is a confirmed bug report: 50, 150, 400 or 1,000. The owner marks reports in the game (**Bug reports**, beside Send feedback; only `AFTERWISH_ADMINS` see it).
- Every payment and purchase is a line in `petals.jsonl` on the server.

## Lines it does not cross

1. No power for petals: no gold, gear, cubes, flames, tokens or anything that makes a hero stronger.
2. No chance: never a wish, a box or a draw. Selling chances also brings Singapore's rules for remote games of chance.
3. Petals cannot be traded, gifted or turned into gold or money.

## Before anyone can pay (Ko Ko decides)

1. Who takes the payment. A "merchant of record" (Paddle, Xsolla, Stripe Managed Payments) is the seller on paper and deals with sales tax and refunds. The account has to be in his name; he enters every key and bank detail himself.
2. The desktop app on Steam: purchases there must go through the Steam Wallet.
3. The price of a petal (planned at about 100 for US$1, so a skin is US$3 to 6).
4. What else is worth buying: outfits, mount looks, emotes, more damage skins.
5. Pages needed first: terms of sale, refunds, a contact address, a line for under-18s (a parent's permission).
6. Every asset sold must have a licence that allows selling it (ASSETS.md: check again at that time).

Then in code: a payment webhook that calls `petalsAdd(..., { paid: true })` once per order number, refunds, a spending limit, and a receipt list.

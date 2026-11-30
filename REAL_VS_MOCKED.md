# Real vs. mocked — Holdtil

Stated plainly. The UI banner always shows **`REAL · BASE MAINNET`**. There is no demo mode in the product.

| Part | Real or mocked | Proof |
|---|---|---|
| Sign in with Base | Real code, Base mainnet; tested with throwaway keys and smart-wallet signatures; and with the owner's real Base Account (2026-11-25) | API + fork tests; owner check |
| Spend Permissions | Signing + live status read from chain built; signed by the owner's real Base Account (2026-11-25). Nothing is spent until Phase 3 | API + fork tests; owner check |
| Refills (stock → USDC → agent wallet) | Real, Base mainnet. Live for every user since 2026-11-30 (rollout step 5), each under their own limits, $5 site-wide cap per refill, $0.02 user-paid gas fee. First prod-spender refill: [tx](https://basescan.org/tx/0xbee60353ef13eb9715d208f052f1491c2441e3a4f0976d4a596f5a2f42a6a2ac) | [first refill](https://basescan.org/tx/0x576245f2149007aeafc3fdc32efd2982d6fd24ae1cca4e4e72b470d75aa58655) |
| More stocks (AAPLc, TSLAc, METAc, GOOGLc, MSFTc) | Real code path. A $1 refill for each simulated on Base mainnet state with the real spender (`eth_simulateV1`). No real refill from these stocks yet: the first one needs the owner's approval | `test/fork/multistock.fork.test.js` |
| Market-hours notice, earned while waiting, spending log | Real: computed from the DB and fresh chain reads (Chainlink price, stock balance). Market hours are a display rule (NYSE calendar); the price guard still decides every sale | API + unit tests |
| Base Builder Code on refills | Real code path, tested (unit + fork simulation). Off until the owner sets `BUILDER_CODE`; first tagged refill pending owner approval | tests; base.dev check after the first tagged refill |
| Fair-price check sold on Bankr (x402, $0.01) | Live on Bankr x402 Cloud since 2026-11-30 at `https://x402.bankr.bot/0xc9a2972529efc54c1dadce42a4736414497059be/fair-price`, all six stocks. Real paid calls on Base mainnet ($0.01 USDC each, by the owner): NVDAc (recorded on /proof, `fairPrice.answered` 1) and TSLAc (answered `sell`; recorded only after the server fix of 2026-11-30). Real Chainlink and Aerodrome reads | `/v1/proof`; `bankr x402 revenue` |
| Holdtil skill for Bankr agents | Written and format-tested (takes a `stock` setting, default NVDAc). Not installed in a real Bankr wallet yet: no dry run and no real refill; the owner skipped the live test for now | `bankr/test/skill.test.js` |
| Receipts and decisions | Real, from DB (`/v1/refills`, agent page) | API tests |
| Holdtil Scout x402 payments | Real, Base mainnet. Scout pays x402stock.xyz $0.03 per call from its own wallet. First payment funded by a manual 0.1 USDC transfer; First Holdtil refill of Scout confirmed 2026-11-27: [tx](https://basescan.org/tx/0x810bc4fbd988dad4e92353f2d4f856131e69b2d25ed0aa27f3d5e978aad36be9), 0.981272 USDC for 0.00661963 NVDAc. Runs on the owner's PC until deploy | [first payment](https://basescan.org/tx/0x57a8130e63de6c5ddd17daa51af113819cc8a2524f9455d4a8e912ef660cf3db) |
| Live refill through the prod spender (Test Agent) | Real, Base mainnet, 2026-11-30: 0.00334006 NVDAc from the owner's Base Account, 0.478788 USDC to the Test Agent wallet, 0.020058 USDC gas fee to the fee wallet. Owner address only, $1 cap | [tx](https://basescan.org/tx/0xbee60353ef13eb9715d208f052f1491c2441e3a4f0976d4a596f5a2f42a6a2ac) |
| Fork tests | Simulations on real Base mainnet state (`eth_simulateV1`), throwaway wallets, nothing broadcast | test output; never shown as product data |
| Gate 0 checks (2026-11-24) | Real mainnet reads + simulations + x402 dry run from an empty wallet; no transaction sent | `docs/gate0/2026-11-24-gate0-report.json` |

**Fallbacks:** none. If a value can't be read, the UI shows "unavailable".

**Live:** the app runs at https://holdtil.xyz (Render API, Vercel client). `/proof` is public. Refills are live for every user since 2026-11-30 under their own limits, with a $5 site-wide cap per refill and a $0.02 user-paid gas fee per refill. This file is updated as each part goes live.

This file, the UI banner, PRD §17 and the code agree. An honest "not yet" beats a fake green badge.

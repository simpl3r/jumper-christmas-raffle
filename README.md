# Jumper Christmas Raffle — Ticket Calculator & Wallet Checker

An unofficial, lightweight web tool for checking your EVM wallet activity and calculating your estimated tickets for the [Jumper Christmas Raffle](https://jumper.xyz/missions/jumper-christmas-raffle) mission.

**Live App:** [jumper-christmas-checker.vercel.app](https://jumper-christmas-checker.vercel.app)

## Features
- **Read-Only Wallet Checker:** Paste any `0x` EVM wallet address (no wallet connection required) to audit completed swaps & bridges during the campaign window (`Dec 22, 11:00 UTC` – `Dec 31, 11:00 UTC`).
- **Automatic Volume Weighting:** Classifies Jumper, Jumper Advanced, and Jumper RWA transactions into `1x` (stable-to-stable), `3x` (non-stable), and `5x` (Jumper RWA), while excluding non-EVM chains, Wrap/Unwrap pairs, Jumper Earn, and Jumper Perps.
- **What-If Ticket Calculator:** Simulate different Jumper Pass levels and swap/bridge volumes to see how much volume is needed for the next multiplier tier.
- **Audited Transactions Table:** Inspect individual transactions with pagination, weight filters, and direct links to LI.FI Scan.
- **Shareable Holiday Pass Card:** Generate a festive 1200×675 PNG raffle ticket card (without exposing your wallet address) to download, copy, or share on X.

## How Tickets Are Calculated
- **Base Tickets** are determined by your **Jumper Pass Level** (check your level on [jumper.xyz/profile](https://jumper.xyz/profile)).
- **Multiplier** is determined by your cumulative **Eligible Volume** (`≥ $1,000` minimum threshold):
  - `1x` weight: Stablecoin ↔ Stablecoin swaps & bridges
  - `3x` weight: Swaps & bridges involving at least one non-stablecoin
  - `5x` weight: Swaps into/out of tokenized RWAs via [Jumper RWA](https://rwa.jumper.xyz/)
- **Total Tickets** = `Base Tickets × Multiplier` (official cap: up to 25 winning tickets / `$500` per wallet; off-chain X repost required).

---

*Unofficial community tool. Built by [@0xS1mpl3r](https://x.com/0xS1mpl3r) with love for [Jumper](https://jumper.xyz).*

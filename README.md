# 🌾 Cozy Couple Farm

A warm, Storybook 2D **True Shared Co-op Farming Game** built on **[jeremyckahn/farmhand](https://github.com/jeremyckahn/farmhand)** (v1.24.4) for two partners to farm together in real time on the 100% free-forever **Firebase Spark Plan** (Hosting + Realtime Database).

> The previous 3D prototype (`v0.4.0`) is preserved on branch `archive/3d-edition` (tag `v0.4-3d`).

## Features
- **True Shared Co-op Farm:** Join with any private 3–12 character Couple Code to share one persistent Field, Forest, Cow Pen, Aging Cellar, Barn, Bank Loan, and Wallet via atomic Firebase RTDB transactions — or play anytime in **Solo Offline Mode**.
- **Full Farmhand Depth:** 20+ seasonal crops, orchards & mining, cow hugging/breeding & Rainbow Cows, cellar fermentation & winemaking, workshop crafting & tool upgrades, crows/storms/lightning rods, dynamic price surges/crashes, and achievements.
- **Hybrid Cozy Time:** Safe capped offline catch-up (`1 day / 30 min`, max `3` days away with attrition/spoilage/loan-interest paused) plus synced **"Sleep Together 🌙"** for full-rules binge play.
- **Cozy Storybook 2D UI:** Dynamic 4-season palettes + live weather particle canvas, **drag-to-farm** pointer strokes, live partner cursor & zone badges, floating emote bursts, activity toasts, Web Audio SFX, adaptive portrait/landscape/desktop PWA, and a Fullscreen toggle.
- **Dual-Mode Farmhand Shuffle:** Live **1v1 Couple Shuffle** table plus lazy-loaded **Classic vs Bot**.

## Development & Verification
```powershell
npm install
npm run dev      # Local Vite dev server (http://localhost:3000)
npm run verify   # Typecheck + Vitest suite + production Vite PWA build
```

## Deploy to Firebase (Spark Plan)
```powershell
npm run build
firebase deploy --only database,hosting
```

## License & Credits
Licensed under **GPL-2.0** (see [LICENSE](./LICENSE)). Built on **Farmhand** by [Jeremy Kahn](https://github.com/jeremyckahn), with logo/art contributions by Kairi and the Farmhand community.

# Apna Hisab Plus - Website

A privacy-first, static personal and small-business accounting web application built with **React + TypeScript + Vite + Tailwind CSS v4**.

## Key Principles

- **No Login Required**: Opens immediately without accounts, passwords, registration, or Google Sign-In.
- **100% LocalStorage Persistence**: All financial records (transactions, income, expenses, savings goals, savings records, business entries/loans, fuel logs, gold calculations, and preferences) are stored locally in your own browser's `localStorage`.
- **Zero Cloud Database / Zero Backend**: No Firebase, no Firestore, no private backend server, and no cloud synchronization of financial records.
- **Static Deployment Ready**: Builds into a pure static bundle (`dist/`) deployable on any static host.
- **10 Global Languages + RTL**: Urdu (`ur`), English (`en`), Arabic (`ar`), Hindi (`hi`), Bengali (`bn`), Turkish (`tr`), Indonesian (`id`), Malay (`ms`), French (`fr`), and Spanish (`es`), with automatic RTL layout for Urdu and Arabic.
- **Automatic IP Country Detection (No GPS)**: Approximate country detection on first visit (`ipwho.is` / `get.geojs.io`) sets flag, currency, and default gold/fuel units without requesting GPS permission. Language is detected independently from browser settings.
- **Country-Specific Gold Calculator**: Accurate unit conversions and karats tailored to each country (e.g. Pakistan: Tola/Masha/Ratti/10g/Gram & 24K/22K/21K/18K; US: Gram/Troy Oz & 24K/22K/18K/14K; UK: Gram/Troy Oz & 24K/22K/18K/9K; Saudi Arabia & India conventions).
- **Live Public Market Rates**: Exchange rates (`open.er-api.com`), international spot gold (`api.gold-api.com`), and official Pakistan OGRA petrol rates (`oilprices.pk`). Unsupported countries display an honest unavailable notice rather than invented rates.

## Local Development

```bash
npm install
npm run dev
```

The development server runs at `http://localhost:3000`.

## Type Check & Production Build

```bash
npm run lint
npm run build
```

Output is written to `dist/`, which can be served as a static website.

## Local Backup & Restore

- Open **Profile → Local Backup & Restore** to export all locally stored records (including **My Maps** saving grids) as a JSON file (`apna-hisab-plus-backup-YYYY-MM-DD.json`).
- Importing a JSON backup **strictly validates** the header, version, unique non-empty IDs, genuine calendar dates, supported currency codes, numeric amounts, fuel/gold records, business entries/loans/repayments, and My Maps saving grids **before** modifying existing records. Invalid or corrupted files are rejected safely.
- Restores use a **snapshot-and-rollback** strategy over browser `localStorage` (note: browser `localStorage` does not provide true multi-key database transactions). Storage quota errors are surfaced explicitly rather than swallowed.
- **Important**: LocalStorage stores **plain, unencrypted JSON**. Clearing browser site data, resetting storage, or uninstalling the browser may permanently delete locally stored records. Export JSON backups regularly.

## No Advertisements

This release is **permanently ad-free**:
- No advertisement placeholders, AdSense/AdMob scripts, ad SDKs, or ad-consent banners are included.
- No analytics or tracking scripts are bundled.

## Future Optional Firebase Support

Firebase and Google Login are intentionally **not installed or configured** in this release. All data access is isolated behind `src/lib/db.ts`.

## Privacy Policy & Disclaimer

The full 11-section Privacy Policy is available directly inside the website under **Profile → Privacy Policy** (disclosing plain unencrypted LocalStorage, no login/backend/ads, IP-based country detection with no GPS, ExchangeRate-API, jsDelivr CDN, Gold-API, OilPrices.pk, GitHub raw Pakistan fuel-price mirror, CoinGecko, Google Fonts, WhatsApp share links, JSON backup/restore, data deletion, disclaimer, and contact options).

## Key Features & Modules

- **Home & Live Market Rates** (`src/components/HomeView.tsx`, `src/components/home/`): Available balance masking, live Petrol/Gold/Dollar cards, Home Hisab ledger, and 6 tool shortcuts (`Gold`, `Petrol`, `Dollar`, `Crypto / USDT`, `Hajj wa Zakat`, `Business Hisab`).
- **Goals Map & Detail Views** (`src/components/GoalsMapView.tsx`, `src/components/goals/GoalDetailView.tsx`): 6 primary Goals (`Gold`, `Petrol`, `Dollar`, `Business`, `Saving Money`, `Education`) with isolated business loss tracking plus positive business profit included in Total Saved, and Hajj, Umrah, and custom goals.
- **My Maps Saving Grid** (`src/components/maps/MyMapsView.tsx`, `src/lib/savingMaps.ts`): Custom multi-day saving grids with mixed button amounts summing exactly to the target amount; included in full JSON export/restore and Clear All Data.
- **Business Accounting** (`src/components/tools/BusinessTool.tsx`, `src/components/business/`): Isolated daily earnings, expenses, cash-in-hand, loan ledger, repayments, and business JSON backup/restore.
- **Insights & History** (`src/components/InsightsView.tsx`, `src/components/HistoryView.tsx`): Charts, breakdowns, and searchable transaction logs.
- **Profile, Settings & Rate Sharing** (`src/components/ProfileView.tsx`, `src/components/profile/RateSharingPage.tsx`, `src/lib/publicRateMessages.ts`): 10 languages (with Urdu/Arabic RTL), country/currency/gold unit preferences, local JSON backup/restore, Privacy Policy, existing WhatsApp summary share, and independent **Share Current Rates on WhatsApp** page with 6 public-only rate cards.

## Repository Structure

```text
.
├── .env.example        # Environment template (no secrets, no ads)
├── .gitignore          # Excludes node_modules, dist, logs, .env*, *.zip
├── index.html          # HTML entry point with metadata & Google Fonts
├── metadata.json       # App metadata
├── package.json        # Dependencies and npm scripts
├── tsconfig.json       # TypeScript configuration
├── vite.config.ts      # Vite + Tailwind v4 configuration
├── README.md           # Documentation
├── public/             # Static public assets
└── src/
    ├── App.tsx         # Root app shell & 4-tab bottom navigation
    ├── main.tsx        # React entry point
    ├── index.css       # Tailwind v4 theme tokens
    ├── types.ts        # Shared TypeScript interfaces
    ├── config/         # Tool registry
    ├── lib/            # LocalStorage DB, accounting, rates, i18n, maps
    └── components/     # Home, tools, business, goals, maps, profile UI
```

> Disclaimer: Financial calculations, currency rates, gold prices, and fuel prices shown on Apna Hisab Plus are provided for informational purposes only and may differ from official market rates. Please verify important financial decisions with local banks, markets, or official sources.

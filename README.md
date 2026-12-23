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

- Open **Profile → Local Backup & Restore** to export all locally stored records as a JSON file (`apna-hisab-plus-backup-YYYY-MM-DD.json`).
- Importing a JSON backup **strictly validates** the schema, header, IDs, dates, currencies, and numeric amounts **before** overwriting existing records. Invalid or corrupted files are rejected safely without damaging existing data.
- **Important**: Clearing browser site data, cookies/storage, or uninstalling the browser may permanently delete locally stored records. Export JSON backups regularly.

## Advertising Configuration (Small Banner Only)

Advertisements are **disabled by default** and no publisher IDs or ad unit IDs are hardcoded.

To enable small responsive banner advertisements later (for example, Google AdSense):

1. Copy `.env.example` to `.env`.
2. Provide your real approved credentials:
   ```env
   VITE_ADS_ENABLED="true"
   VITE_ADSENSE_CLIENT_ID="ca-pub-YOUR_ACTUAL_PUBLISHER_ID"
   VITE_ADSENSE_SLOT_ID="YOUR_ACTUAL_BANNER_SLOT_ID"
   ```
3. Run `npm run build` and redeploy.

Built-in advertising safeguards (`src/config/adsConfig.ts` & `src/components/BannerAdSlot.tsx`):
- Small horizontal bottom banner container only (`max-height: 90px`).
- Never full-screen, interstitial, pop-up, forced video, or auto-audio.
- Always labeled **Advertisement** / **Sponsored**.
- Explicit user consent is required before any third-party ad script loads (manageable anytime from **Profile → Advertising Privacy Preferences**).
- Financial records, transactions, income, expenses, and savings data are never sent to advertising providers.

## Future Optional Firebase Support

Firebase and Google Login are intentionally **not installed or configured** in this release. All data access is isolated behind `src/lib/db.ts`, keeping the architecture straightforward to extend with an optional opt-in cloud sync module in the future without changing anonymous local-first usage.

## Privacy Policy & Disclaimer

The full 12-section Privacy Policy is available directly inside the website under **Profile → Privacy Policy** (covering IP country detection, LocalStorage storage, no login, no Firebase/backend, no cloud storage, market-rate APIs, third-party advertising disclosures, JSON backup/restore, data deletion, disclaimer, and contact options).

## Key Features & Modules

- **Home & Live Market Rates** (`src/components/HomeView.tsx`, `src/components/home/`): Available balance masking, live Petrol/Gold/Dollar cards, Home Hisab ledger, and 6 tool shortcuts (`Gold`, `Petrol`, `Dollar`, `Crypto / USDT`, `Hajj wa Zakat`, `Business Hisab`).
- **Goals Map & Detail Views** (`src/components/GoalsMapView.tsx`, `src/components/goals/GoalDetailView.tsx`): 6 primary Goals (`Gold`, `Petrol`, `Dollar`, `Business`, `Saving Money`, `Education`) with isolated business loss tracking plus Hajj, Umrah, and custom goals.
- **My Maps Saving Grid** (`src/components/maps/MyMapsView.tsx`, `src/lib/savingMaps.ts`): Custom multi-day saving grids with mixed button amounts summing exactly to the target amount.
- **Business Accounting** (`src/components/tools/BusinessTool.tsx`, `src/components/business/`): Isolated daily earnings, expenses, cash-in-hand, loan ledger, repayments, and business JSON backup/restore.
- **Insights & History** (`src/components/InsightsView.tsx`, `src/components/HistoryView.tsx`): Charts, breakdowns, and searchable transaction logs.
- **Profile, Settings & Rate Sharing** (`src/components/ProfileView.tsx`, `src/components/profile/RateSharingPage.tsx`, `src/lib/publicRateMessages.ts`): 10 languages (with Urdu/Arabic RTL), country/currency/gold unit preferences, local JSON backup/restore, advertising consent, Privacy Policy, existing WhatsApp summary share, and independent **Share Current Rates on WhatsApp** page with 6 public-only rate cards.

## Repository Structure

```text
.
├── .env.example        # Optional banner-ad env template (no secrets)
├── .gitignore          # Excludes node_modules, dist, logs, .env*, *.zip
├── index.html          # HTML entry point with metadata & fonts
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
    ├── config/         # Tool registry & optional ad safeguards
    ├── lib/            # LocalStorage DB, accounting, rates, i18n, maps
    └── components/     # Home, tools, business, goals, maps, profile UI
```

> Disclaimer: Financial calculations, currency rates, gold prices, and fuel prices shown on Apna Hisab Plus are provided for informational purposes only and may differ from official market rates. Please verify important financial decisions with local banks, markets, or official sources.

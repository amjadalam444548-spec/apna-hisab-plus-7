/**
 * Static SEO guide generator for Apna Hisab Plus.
 *
 * Generates real, crawlable, ad-free static HTML tool pages under `public/<slug>/index.html`
 * so search engines can index original explanatory content for every implemented tool
 * WITHOUT requiring JS execution or server rewrite rules.
 *
 * Optional sitemap generation (ONLY when a real verified production domain is supplied):
 *   SITE_URL=https://your-verified-domain node scripts/generate-seo.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const RAW_SITE_URL = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
const HAS_VALID_SITE_URL = /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?::\d+)?$/i.test(RAW_SITE_URL);

const PAGES = [
  {
    slug: 'gold-calculator',
    toolQuery: 'gold',
    title: 'Gold Calculator (24K, 22K, 21K, 18K) – Apna Hisab Plus',
    description:
      'Calculate gold value in Tola, Masha, Ratti, 10g, Gram, and Troy Oz for 24K, 22K, 21K, and 18K purity with live spot reference rates.',
    heading: 'Gold Calculator — Live Spot Reference & Purity Converter',
    intro:
      'Apna Hisab Plus lets you calculate buy and sell gold values using live international spot gold (XAU/USD) converted into your chosen currency, or by entering your local sarafa rate manually.',
    sections: [
      {
        h2: 'Supported Karats & Weight Units',
        body: 'Convert seamlessly between 24K, 22K, 21K, and 18K purity (plus 14K and 9K for applicable countries) across Tola (11.6638g), Masha (0.9720g), Ratti (0.1215g), 10 Grams, Gram, and Troy Ounce (31.1035g).',
      },
      {
        h2: 'Local Privacy & Calculation History',
        body: 'Every calculation you save stays inside your own browser LocalStorage as part of your exportable JSON backup—no login or cloud upload required.',
      },
    ],
    related: ['petrol-calculator', 'currency-converter', 'zakat-calculator', 'savings-goals'],
  },
  {
    slug: 'petrol-calculator',
    toolQuery: 'petrol',
    title: 'Petrol Calculator & Fuel Expense Log – Apna Hisab Plus',
    description:
      'Calculate petrol cost per trip using Pakistan OGRA rates or custom per-litre prices, and keep vehicle fuel logs stored locally on your device.',
    heading: 'Petrol Calculator — Trip Cost & Vehicle Fuel Log',
    intro:
      'Estimate fuel required and total trip expenses using official Pakistan OGRA Motor Spirit (petrol) rates when online, or enter any local price per litre or gallon anywhere in the world.',
    sections: [
      {
        h2: 'What This Tool Supports',
        body: 'Calculate mileage-based trip costs, compare historical Pakistan petrol price notifications, and log vehicle refills with date, units, odometer, and notes.',
      },
      {
        h2: 'Looking for Diesel Prices?',
        body: 'Open the dedicated Diesel Price Tracker (High Speed Diesel — HSD) to check cross-checked third-party OGRA mirror records, official notification PDFs, and diesel fuel cost estimates.',
      },
    ],
    related: ['diesel-calculator', 'gold-calculator', 'personal-hisab', 'business-hisab'],
  },
  {
    slug: 'currency-converter',
    toolQuery: 'dollar',
    title: 'USD & Currency Converter (12 Currencies) – Apna Hisab Plus',
    description:
      'Convert USD, PKR, SAR, AED, GBP, EUR, INR, TRY, IDR, MYR, BDT, and KWD with live mid-market reference rates directly in your browser.',
    heading: 'Dollar & Multi-Currency Converter',
    intro:
      'Quickly convert US Dollar (USD) and 11 additional major currencies using live mid-market reference exchange rates fetched directly from public APIs with local caching for offline fallback.',
    sections: [
      {
        h2: 'Supported Currencies',
        body: 'PKR, USD, SAR, GBP, INR, AED, TRY, IDR, MYR, BDT, EUR, and KWD. Mid-market reference rates are informational and may differ from local bank or exchange-company counters.',
      },
      {
        h2: 'Share Current Rates on WhatsApp',
        body: 'Use Profile → Share Current Rates on WhatsApp to send clean, public-only currency, gold, petrol, and diesel rate summaries without sharing any private financial records.',
      },
    ],
    related: ['diesel-calculator', 'gold-calculator', 'business-hisab', 'zakat-calculator'],
  },
  {
    slug: 'business-hisab',
    toolQuery: 'business',
    title: 'Business Hisab, Profit & Loan Ledger – Apna Hisab Plus',
    description:
      'Track daily shop earnings, expenses, net profit, Cash in Hand, loans given and taken, and partial repayments locally with JSON backup.',
    heading: 'Business Hisab — Daily Shop Accounts & Loan Ledger',
    intro:
      'Built for shopkeepers and small businesses, Business Hisab keeps earnings, expenses, profit and loss, Cash in Hand, and customer/supplier loans neatly organized in one private local ledger.',
    sections: [
      {
        h2: 'Accurate Profit & Loan Separation',
        body: 'Net profit equals business earnings minus business expenses. Loans given, loans taken, and partial repayments affect Cash in Hand and outstanding balances without distorting profit.',
      },
      {
        h2: 'Backup & Currency Isolation',
        body: 'Filter accounts by Daily, Weekly, Monthly, or All-Time views, isolate each currency cleanly, and export dedicated business backups or full app JSON backups anytime.',
      },
    ],
    related: ['personal-hisab', 'savings-goals', 'currency-converter', 'my-maps'],
  },
  {
    slug: 'personal-hisab',
    toolQuery: 'home_hisab',
    title: 'Personal & Household Hisab Ledger – Apna Hisab Plus',
    description:
      'Track monthly household income, daily expenses, and remaining budget percentages privately inside your browser with zero ads or login.',
    heading: 'Personal & Household Hisab Ledger',
    intro:
      'Record everyday household income and expenses to see exactly how much budget remains for the day, week, month, or all time—with a clear visual expense-versus-remaining breakdown.',
    sections: [
      {
        h2: 'No Mandatory Account',
        body: 'Open the ledger instantly without sign-up, passwords, or cloud synchronization. All entries stay locally in your browser until you export or delete them.',
      },
      {
        h2: 'Balance Privacy Toggle',
        body: 'Mask sensitive amounts on the home screen anytime with one tap when checking your balance in public.',
      },
    ],
    related: ['business-hisab', 'savings-goals', 'my-maps', 'education-fund'],
  },
  {
    slug: 'zakat-calculator',
    toolQuery: 'hajj_zakat',
    title: 'Zakat, Fitrana, Qurbani & Hajj Calculator – Apna Hisab Plus',
    description:
      'Calculate Zakat (2.5% above Nisab), Fitrana, Qurbani 7-share estimates, Sadqa, and Hajj/Umrah budgets privately in your browser.',
    heading: 'Zakat, Fitrana, Qurbani & Hajj wa Zakat Calculators',
    intro:
      'Compute annual Zakat obligations based on cash, bank balances, gold, silver, business assets, receivables, and deductible liabilities against configurable Gold or Silver Nisab thresholds.',
    sections: [
      {
        h2: 'Included Islamic Financial Calculators',
        body: 'Includes Zakat (2.5% when net zakatable wealth meets or exceeds Nisab), Fitrana by household size and food preset, Qurbani goat/cow/7-share totals, Sadqa/Kaffara/Nazar, and Hajj/Umrah reference planning.',
      },
      {
        h2: 'Configurable Reference Estimates',
        body: 'Default reference figures are editable starting estimates—always confirm final religious rulings and local prices with qualified scholars and local markets.',
      },
    ],
    related: ['gold-calculator', 'savings-goals', 'currency-converter', 'my-maps'],
  },
  {
    slug: 'diesel-calculator',
    toolQuery: 'diesel',
    title: 'Diesel Price Tracker (HSD) & Calculator – Apna Hisab Plus',
    description:
      'Track Pakistan High Speed Diesel (HSD) reference prices in PKR per litre with OGRA notification IDs, PDF links, historical analytics, and cost calculator.',
    heading: 'Diesel Price Tracker (HSD) & Cost Calculator',
    intro:
      'Monitor Pakistan High Speed Diesel (HSD) reference rates in PKR per litre parsed through third-party mirrors (OilPrices.pk cross-checked with the quantanow GitHub dataset) with direct links to official OGRA notification PDFs.',
    sections: [
      {
        h2: 'Third-Party Mirror Verification & Transparency',
        body: 'Data is retrieved every 24 hours from third-party mirrors and is NOT a direct government API. Rates are cross-checked before updating, discrepancies are flagged instead of silently accepted, and each notification links to its original OGRA PDF.',
      },
      {
        h2: 'Analytics & Diesel Cost Calculator',
        body: 'Review historical price movements and daily changes above the litres/amount calculator, and optionally save diesel fill-ups locally inside your browser.',
      },
    ],
    related: ['petrol-calculator', 'gold-calculator', 'currency-converter', 'business-hisab'],
  },
  {
    slug: 'savings-goals',
    toolQuery: 'map',
    title: 'Savings Goals & Total Saved Map – Apna Hisab Plus',
    description:
      'Track six primary savings goals (Gold, Petrol, Dollar, Business, Saving Money, Education) plus Hajj, Umrah, and custom goals.',
    heading: 'Savings Goals Map & Total Saved Overview',
    intro:
      'Organize savings into dedicated goals—Gold, Petrol, Dollar, Business, Saving Money, and Education—plus Hajj, Umrah, and custom targets with deposits, withdrawals, deadlines, and daily saving plans.',
    sections: [
      {
        h2: 'Accurate Combined Total Saved',
        body: 'Total Saved combines the positive balances of the six primary goals with positive business net profit exactly once. Business losses remain visible in the Business account and never reduce other goals.',
      },
      {
        h2: 'Duplicate-ID Protection',
        body: 'Every savings goal summary deduplicates entry IDs consistently and backup imports reject duplicate IDs before modifying stored data.',
      },
    ],
    related: ['my-maps', 'personal-hisab', 'business-hisab', 'education-fund'],
  },
  {
    slug: 'my-maps',
    toolQuery: 'my_maps',
    title: 'My Maps Saving Grid Planner – Apna Hisab Plus',
    description:
      'Create interactive multi-day saving grids with mixed deposit buttons that sum exactly to your target saving goal.',
    heading: 'My Maps — Interactive Saving Grid Challenges',
    intro:
      'Turn any target—Hajj, Umrah, Gold, Education, Business, Petrol, Dollar, or a custom goal—into a motivating multi-day saving grid with mixed small, medium, and large button amounts that add up to your exact target.',
    sections: [
      {
        h2: 'Track Every Paid Box',
        body: 'Tap each box as you save it to mark it paid, watch your progress bar update immediately, and mark your map complete once every cell is paid.',
      },
      {
        h2: 'Included in Backup & Clear All Data',
        body: 'My Maps grids are included in full JSON export and validated restore backups, and removed cleanly when you run Clear All Data.',
      },
    ],
    related: ['savings-goals', 'personal-hisab', 'zakat-calculator', 'education-fund'],
  },
  {
    slug: 'education-fund',
    toolQuery: 'education',
    title: 'Education Fund & Fee Savings Planner – Apna Hisab Plus',
    description:
      'Plan school, college, or university tuition savings goals and record deposits and withdrawals locally with no ads or login.',
    heading: 'Education Savings & Budget Planner',
    intro:
      'Set a tuition or semester savings target, track every deposit and withdrawal in your selected currency, and review progress inside your unified Apna Hisab Plus savings map.',
    sections: [
      {
        h2: 'Simple & Private Tracking',
        body: 'Student names, institution notes, and fund targets are strictly optional and stored exclusively in your browser LocalStorage.',
      },
      {
        h2: 'Backup Support',
        body: 'Export regular JSON backups from Profile & Settings to safeguard your education fund records across devices or browser resets.',
      },
    ],
    related: ['savings-goals', 'personal-hisab', 'my-maps', 'business-hisab'],
  },
];

const LABELS = Object.fromEntries(PAGES.map((p) => [p.slug, p.heading.split(' — ')[0]]));

function renderHtml(page) {
  const canonicalTag = HAS_VALID_SITE_URL
    ? `\n    <link rel="canonical" href="${RAW_SITE_URL}/${page.slug}/" />`
    : '';
  const ogUrlTag = HAS_VALID_SITE_URL
    ? `\n    <meta property="og:url" content="${RAW_SITE_URL}/${page.slug}/" />`
    : '';

  const schemaObj = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: page.title.replace(' – Apna Hisab Plus', ''),
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'All',
    description: page.description,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
  if (HAS_VALID_SITE_URL) schemaObj.url = `${RAW_SITE_URL}/${page.slug}/`;

  const relatedLinks = page.related
    .map(
      (slug) =>
        `<li><a href="/${slug}/" class="link-card">${LABELS[slug] || slug}</a></li>`
    )
    .join('\n          ');

  const sectionHtml = page.sections
    .map(
      (s) => `
      <section class="card">
        <h2>${s.h2}</h2>
        <p>${s.body}</p>
      </section>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en" dir="ltr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${page.title}</title>
    <meta name="description" content="${page.description}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Apna Hisab Plus" />
    <meta property="og:title" content="${page.title}" />
    <meta property="og:description" content="${page.description}" />${ogUrlTag}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${page.title}" />
    <meta name="twitter:description" content="${page.description}" />
    <meta name="theme-color" content="#0B7A43" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />${canonicalTag}
    <script type="application/ld+json">${JSON.stringify(schemaObj)}</script>
    <style>
      :root { color-scheme: light; }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        background: #FFF8F0;
        color: #171717;
        line-height: 1.6;
      }
      header {
        background: #0B7A43;
        color: #fff;
        padding: 18px 20px;
      }
      .wrap {
        max-width: 720px;
        margin: 0 auto;
      }
      .brand {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        color: #fff;
        text-decoration: none;
        font-weight: 800;
        font-size: 16px;
      }
      main {
        padding: 24px 20px 40px;
      }
      h1 {
        font-size: 28px;
        line-height: 1.25;
        margin: 0 0 12px;
        color: #171717;
      }
      .lead {
        font-size: 16px;
        color: #4b5563;
        margin: 0 0 20px;
      }
      .cta {
        display: inline-block;
        background: #F97316;
        color: #fff;
        text-decoration: none;
        font-weight: 800;
        padding: 12px 20px;
        border-radius: 12px;
        margin-bottom: 24px;
      }
      .cta:hover { background: #EA580C; }
      .card {
        background: #fff;
        border: 1px solid #C4E2D2;
        border-radius: 16px;
        padding: 18px 20px;
        margin-bottom: 14px;
      }
      .card h2 {
        font-size: 18px;
        margin: 0 0 8px;
        color: #0B7A43;
      }
      .card p {
        margin: 0;
        color: #374151;
        font-size: 15px;
      }
      ul.links {
        list-style: none;
        padding: 0;
        margin: 10px 0 0;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
        gap: 10px;
      }
      .link-card {
        display: block;
        background: #E8F5EC;
        border: 1px solid #C4E2D2;
        color: #0B7A43;
        text-decoration: none;
        font-weight: 700;
        font-size: 14px;
        padding: 10px 14px;
        border-radius: 12px;
      }
      footer {
        font-size: 12px;
        color: #6b7280;
        margin-top: 24px;
        padding-top: 14px;
        border-top: 1px solid #C4E2D2;
      }
      footer a { color: #0B7A43; font-weight: 600; }
    </style>
  </head>
  <body>
    <header>
      <div class="wrap">
        <a class="brand" href="/">
          <img src="/favicon.svg" alt="Apna Hisab Plus" width="32" height="32" />
          <span>Apna Hisab Plus</span>
        </a>
      </div>
    </header>
    <main>
      <div class="wrap">
        <h1>${page.heading}</h1>
        <p class="lead">${page.intro}</p>
        <a class="cta" href="/?tool=${page.toolQuery}">Open Interactive Tool →</a>
        ${sectionHtml}
        <section class="card">
          <h2>Related Financial Tools</h2>
          <ul class="links">
          ${relatedLinks}
          </ul>
        </section>
        <footer>
          <p>
            Apna Hisab Plus is an ad-free, local-only web application. All financial records stay in your browser LocalStorage.
            <a href="/">Open Dashboard</a> · <a href="/?tool=profile">Privacy Policy &amp; Backup</a>
          </p>
        </footer>
      </div>
    </main>
  </body>
</html>
`;
}

for (const page of PAGES) {
  const dir = path.join(PUBLIC_DIR, page.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), renderHtml(page), 'utf8');
}
console.log(`Generated ${PAGES.length} static SEO guide pages under public/.`);

if (HAS_VALID_SITE_URL) {
  const urls = ['/', ...PAGES.map((p) => `/${p.slug}/`)];
  const today = new Date().toISOString().slice(0, 10);
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${RAW_SITE_URL}${u}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u === '/' ? 'daily' : 'weekly'}</changefreq>
    <priority>${u === '/' ? '1.0' : '0.8'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.writeFileSync(
    path.join(PUBLIC_DIR, 'robots.txt'),
    `User-agent: *\nAllow: /\n\nSitemap: ${RAW_SITE_URL}/sitemap.xml\n`,
    'utf8'
  );
  console.log(`Generated public/sitemap.xml (${urls.length} URLs) and updated public/robots.txt for ${RAW_SITE_URL}.`);
} else {
  console.log(
    'Skipped sitemap.xml absolute URLs because SITE_URL is not set (no domain invented). ' +
      'Run: SITE_URL=https://your-verified-domain node scripts/generate-seo.mjs'
  );
}

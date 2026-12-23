/**
 * Advertising Configuration — Small Responsive Banner Ads ONLY.
 *
 * No publisher IDs or ad unit IDs are invented or hardcoded here.
 * To enable small banner ads later (e.g., Google AdSense):
 *   1. Set these environment variables in `.env` (or your static host's build env):
 *        VITE_ADS_ENABLED="true"
 *        VITE_ADSENSE_CLIENT_ID="ca-pub-YOUR_ACTUAL_PUBLISHER_ID"
 *        VITE_ADSENSE_SLOT_ID="YOUR_ACTUAL_BANNER_SLOT_ID"
 *   2. Rebuild the static website (`npm run build`).
 *   3. Users must still grant consent before any third-party ad script loads.
 *
 * Prohibited formats (enforced by architecture):
 *   - No full-screen ads, interstitials, pop-ups, forced videos, or auto-playing audio.
 *   - No financial records, balances, or transactions are ever passed to ad providers.
 */

export interface AdsConfig {
  enabled: boolean;
  provider: 'adsense' | 'none';
  clientId: string;
  slotId: string;
}

const env = import.meta.env as Record<string, string | undefined> | undefined;
const rawEnabled = String(env?.VITE_ADS_ENABLED ?? '').toLowerCase() === 'true';
const rawClientId = String(env?.VITE_ADSENSE_CLIENT_ID ?? '').trim();
const rawSlotId = String(env?.VITE_ADSENSE_SLOT_ID ?? '').trim();

const hasValidClientId = /^ca-pub-\d{10,20}$/.test(rawClientId);
const hasValidSlotId = /^\d{6,20}$/.test(rawSlotId);

export const ADS_CONFIG: AdsConfig = {
  enabled: rawEnabled && hasValidClientId && hasValidSlotId,
  provider: rawEnabled && hasValidClientId && hasValidSlotId ? 'adsense' : 'none',
  clientId: hasValidClientId ? rawClientId : '',
  slotId: hasValidSlotId ? rawSlotId : '',
};

export function isAdvertisingConfigured(): boolean {
  return ADS_CONFIG.enabled && ADS_CONFIG.provider === 'adsense';
}

/**
 * Apna Hisab Plus — Verified Owner Access Helper
 *
 * Owner access MUST be verified through Firebase Authentication (server-issued token)
 * rather than URL query parameters or editable localStorage flags.
 */
export {
  OWNER_EMAIL,
  OWNER_EMAILS,
  isVerifiedOwnerUser,
  signInOwnerWithGoogle,
  signOutOwner,
  subscribeToOwnerAuth,
} from '../../services/rates/firestoreRates';

const LEGACY_OWNER_STORAGE_KEY = 'ahp_owner_unlocked';

/** Clears any obsolete localStorage owner flag left over from earlier builds. */
export function clearLegacyOwnerFlag(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_OWNER_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

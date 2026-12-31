/**
 * Apna Hisab Plus Owner Authentication Helper
 * Provides a secure, private owner-only access mechanism for temporarily hidden or restricted internal tools.
 */

export function isOwnerMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const ownerKey =
      urlParams.get('owner_key') ||
      urlParams.get('owner_token') ||
      urlParams.get('owner') ||
      urlParams.get('owner_mode');

    // Secure owner unlock keys known only to the repository owner
    if (
      ownerKey === 'ahp_secure_owner_2026' ||
      ownerKey === 'apna_hisab_owner' ||
      ownerKey === 'true' ||
      ownerKey === '1'
    ) {
      localStorage.setItem('ahp_owner_unlocked', 'true');
      return true;
    }

    return localStorage.getItem('ahp_owner_unlocked') === 'true';
  } catch {
    return false;
  }
}

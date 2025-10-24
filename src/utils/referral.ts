/**
 * Simple referral utility functions
 */

const REFERRER_STORAGE_KEY = 'minerf_referrer';

/**
 * Save referrer address to localStorage for a specific token
 */
export const saveReferrer = (referrerAddress: string, tokenAddress: string): void => {
  try {
    const referrers = getReferrers();
    referrers[tokenAddress] = referrerAddress;
    localStorage.setItem(REFERRER_STORAGE_KEY, JSON.stringify(referrers));
  } catch (error) {
    console.error('Failed to save referrer:', error);
  }
};

/**
 * Get referrer address for a specific token
 */
export const getReferrer = (tokenAddress: string): string | null => {
  try {
    const referrers = getReferrers();
    return referrers[tokenAddress] || null;
  } catch (error) {
    console.error('Failed to get referrer:', error);
    return null;
  }
};

/**
 * Get all referrers from localStorage
 */
export const getReferrers = (): Record<string, string> => {
  try {
    const stored = localStorage.getItem(REFERRER_STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.error('Failed to get referrers:', error);
    return {};
  }
};

/**
 * Clear referrer after successful purchase
 */
export const clearReferrer = (tokenAddress: string): void => {
  try {
    const referrers = getReferrers();
    delete referrers[tokenAddress];
    localStorage.setItem(REFERRER_STORAGE_KEY, JSON.stringify(referrers));
  } catch (error) {
    console.error('Failed to clear referrer:', error);
  }
}; 
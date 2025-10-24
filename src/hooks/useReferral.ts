import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { saveReferrer } from '@/utils/referral';

/**
 * Custom hook to handle referral link detection and saving
 * Can be used on any page to automatically detect and save referrer information
 */
export const useReferral = (tokenAddress?: string) => {
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!tokenAddress) return;

    const referrer = searchParams.get('ref');
    if (referrer && /^0x[a-fA-F0-9]{40}$/.test(referrer)) {
      saveReferrer(referrer, tokenAddress);
      console.log('Referrer saved:', referrer);
    }
  }, [searchParams, tokenAddress]);
};

export default useReferral; 
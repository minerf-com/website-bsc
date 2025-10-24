import { useState, useEffect } from 'react';
import { useAccount, useReadContract } from 'wagmi';
import { MINER_GAME_MANAGER_ADDRESS, MINER_GAME_MANAGER_ABI } from '@/config/contracts';
import { MINER_GAME_MANAGER_ADDRESS as MINER_GAME_MANAGER_ADDRESS_V1, MINER_GAME_MANAGER_ABI as MINER_GAME_MANAGER_ABI_V1 } from '@/config/v1/contracts';
import Modal from '@/components/Modal';
import Button from '@/components/Button';

import styles from './ReferralModal.module.scss';
import { formatTokenAmount } from '@/utils/formatters';

interface ReferralModalProps {
  isOpen: boolean;
  onClose: () => void;
  tokenAddress: string;
  tokenSymbol?: string;
}

const v1TokenAddress = '0x7adc9340565b3006aa996209745af9ba2689c225';

export default function ReferralModal({ isOpen, onClose, tokenAddress, tokenSymbol = 'TOKEN' }: ReferralModalProps) {
  const { address } = useAccount();
  const [copySuccess, setCopySuccess] = useState(false);

  // Get referral data
  const { data: referrals } = useReadContract({
    address: tokenAddress.toLowerCase() === v1TokenAddress ? MINER_GAME_MANAGER_ADDRESS_V1 as `0x${string}` : MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'getReferrals',
    args: [tokenAddress as `0x${string}`, address as `0x${string}`],
    query: { enabled: !!address }
  });

  // Get referral bonus paid
  const { data: referralBonusPaid } = useReadContract({
    address: tokenAddress.toLowerCase() === v1TokenAddress ? MINER_GAME_MANAGER_ADDRESS_V1 as `0x${string}` : MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'referralBonusPaid',
    args: [tokenAddress as `0x${string}`, address as `0x${string}`],
    query: { enabled: !!address }
  });

  const referralLink = address ? `${window.location.origin}/${tokenAddress}?ref=${address}` : '';
  const totalReferrals = referrals ? referrals.length : 0;
  const totalEarnings = referralBonusPaid || BigInt(0);

  const handleCopyLink = async () => {
    if (!referralLink) return;
    
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      console.error('Failed to copy link:', error);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className={styles.content}>
        <h2>Referral Program</h2>
        <p>SHARE YOUR REFERRAL LINK WITH FRIENDS AND EARN A 2.5% BONUS OF WHATEVER ${tokenSymbol.toUpperCase()} THEY MINE!</p>
        
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>TOTAL REFERRALS</div>
            <div className={styles.statValue}>{totalReferrals}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>TOTAL {tokenSymbol.toUpperCase()} EARNED</div>
            <div className={styles.statValue}>
              {(() => {
                const formatted = formatTokenAmount(totalEarnings);
                return `${formatted.value}${formatted.unit} $${tokenSymbol}`;
              })()}
            </div>
          </div>
        </div>

        <div className={styles.referralLink}>
          <div className={styles.referralLabel}>YOUR REFERRAL LINK</div>
          <div className={styles.referralLinkText}>
            {referralLink}
          </div>
        </div>

        <div className={styles.buttonContainer}>
          <Button onClick={handleCopyLink} fullWidth>
            {copySuccess ? 'COPIED!' : 'COPY'}
          </Button>
        </div>
      </div>
    </Modal>
  );
} 
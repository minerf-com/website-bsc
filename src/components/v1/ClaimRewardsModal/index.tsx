import { useState } from 'react';
import { useWriteContract, useAccount, useWaitForTransactionReceipt, useReadContract } from 'wagmi';
import { MINER_GAME_MANAGER_ADDRESS, MINER_GAME_MANAGER_ABI } from '@/config/v1/contracts';
import Modal from '@/components/Modal';
import Button from '@/components/Button';
import TransactionModal from '@/components/TransactionModal';

import styles from './ClaimRewardsModal.module.scss';
import { formatTokenAmount } from '@/utils/formatters';

interface ClaimRewardsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tokenAddress: `0x${string}`;
  tokenSymbol: string;
}

export default function ClaimRewardsModal({ isOpen, onClose, onSuccess, tokenAddress, tokenSymbol }: ClaimRewardsModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [txStatus, setTxStatus] = useState<'idle' | 'pending' | 'confirming' | 'success' | 'error'>('idle');
  const { writeContractAsync } = useWriteContract();
  const { address } = useAccount();

  // Fetch pending rewards and power bill
  const { data: pendingRewards } = useReadContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'pendingRewards',
    args: [tokenAddress, address as `0x${string}`],
    query: {
      enabled: !!address && isOpen,
      refetchInterval: 2000,
    },
  });

  const { data: pendingPowerBill } = useReadContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'pendingPowerBill',
    args: [tokenAddress, address as `0x${string}`],
    query: {
      enabled: !!address && isOpen,
      refetchInterval: 2000,
    },
  });

  // Watch for transaction confirmation
  const { isSuccess, isError } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  // Handle transaction success/failure
  if (isSuccess && txStatus === 'confirming') {
    setTxStatus('success');
  } else if (isError && txStatus === 'confirming') {
    setTxStatus('error');
    setError('Transaction failed. Please try again.');
  }

  const rewardsAmount = pendingRewards || BigInt(0);
  const powerBillAmount = pendingPowerBill || BigInt(0);
  const netRewards = rewardsAmount > powerBillAmount ? rewardsAmount - powerBillAmount : BigInt(0);

  const handleClaimRewards = async () => {
    if (!address) {
      setError('Please connect your wallet first');
      return;
    }

    if (netRewards <= 0) {
      setError('No rewards available to claim');
      return;
    }
    
    try {
      setTxStatus('pending');
      setError(null);
      
      const hash = await writeContractAsync({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'claimRewards',
        args: [tokenAddress],
      });

      setTxHash(hash);
      setTxStatus('confirming');
    } catch (error) {
      console.error('Failed to claim rewards:', error);
      setError(error instanceof Error ? error.message : 'Failed to claim rewards. Please try again.');
      setTxStatus('error');
    }
  };

  const handleTransactionClose = () => {
    setTxStatus('idle');
    setTxHash(undefined);
    setError(null);
  };

  const handleTransactionSuccess = () => {
    onSuccess();
    onClose();
    handleTransactionClose();
  };

  return (
    <>
      <Modal isOpen={isOpen && txStatus === 'idle'} onClose={onClose}>
        <div className={styles.content}>
          <h2>Claim Rewards</h2>
          <p>Review your mining rewards and power costs below.</p>

          <div className={styles.rewardsSummary}>
            <div className={styles.summaryRow}>
              <span className={styles.label}>Gross Rewards:</span>
              <span className={styles.value}>
                {(() => {
                  const formatted = formatTokenAmount(pendingRewards || BigInt(0));
                  return `${formatted.value}${formatted.unit} $${tokenSymbol}`;
                })()}
              </span>
            </div>
            
            <div className={styles.summaryRow}>
              <span className={styles.label}>Power Bill:</span>
              <span className={`${styles.value} ${styles.negative}`}>
                {(() => {
                  const formatted = formatTokenAmount(pendingPowerBill || BigInt(0));
                  return `${formatted.value}${formatted.unit} $${tokenSymbol}`;
                })()}
              </span>
            </div>
            
            <div className={styles.divider}></div>
            
            <div className={`${styles.summaryRow} ${styles.total}`}>
              <span className={styles.label}>Net Rewards:</span>
              <span className={`${styles.value} ${netRewards > 0 ? styles.positive : styles.zero}`}>
                {(() => {
                  const formatted = formatTokenAmount(netRewards);
                  return `${formatted.value}${formatted.unit} $${tokenSymbol}`;
                })()}
              </span>
            </div>
          </div>

          {error && txStatus === 'idle' && (
            <p className={styles.error}>
              {error}
            </p>
          )}

          <div className={styles.buttonGroup}>
            <Button 
              fullWidth 
              onClick={handleClaimRewards}
              disabled={netRewards <= 0}
            >
              {netRewards > 0 ? 'Claim Rewards' : 'No Rewards Available'}
            </Button>
          </div>
        </div>
      </Modal>

      <TransactionModal
        isOpen={txStatus !== 'idle'}
        onClose={handleTransactionClose}
        status={txStatus === 'idle' ? 'pending' : txStatus}
        txHash={txHash}
        title="Claim Mining Rewards"
        description={`Successfully claimed $${tokenSymbol} mining rewards!`}
        error={error || undefined}
        onSuccess={handleTransactionSuccess}
      />
    </>
  );
} 
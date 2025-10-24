import { useState, useEffect } from 'react';
import { useWriteContract, useAccount, useWaitForTransactionReceipt, useReadContract, useSimulateContract, useBalance } from 'wagmi';
import { MINER_GAME_MANAGER_ADDRESS, MINER_GAME_MANAGER_ABI } from '@/config/contracts';
import { useGameDetails, ERC20_ABI } from '@/hooks/useGames';
import { formatHashrate, formatPowerConsumption, formatBlocksUntilHalving, formatTokenAmount, formatSeconds } from '@/utils/formatters';
import { formatEther } from 'viem';
import Modal from '@/components/Modal';
import Button from '@/components/Button';
import TransactionModal from '@/components/TransactionModal';

import styles from './ClaimRefundModal.module.scss';

interface ClaimRefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tokenAddress: `0x${string}`;
  tokenSymbol: string;
}

export default function ClaimRefundModal({ isOpen, onClose, onSuccess, tokenAddress, tokenSymbol }: ClaimRefundModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [txStatus, setTxStatus] = useState<'idle' | 'pending' | 'confirming' | 'success' | 'error'>('idle');
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContractAsync } = useWriteContract();
  const { address } = useAccount();

  // Calculate time until claim is available
  const [timeUntilClaim, setTimeUntilClaim] = useState<bigint>(BigInt(0));

  const blockchainData = useGameDetails(tokenAddress as `0x${string}`);

  const { data: refundClaimLockTime } = useReadContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'refundClaimTime',
    query: {
      enabled: !!tokenAddress && isOpen,
    },
  });

  useEffect(() => {
    const updateTimeUntilClaim = () => {
      if (blockchainData && refundClaimLockTime) {
        const now = BigInt(Math.floor(Date.now() / 1000));
        const timeRemaining = blockchainData.createdAt + refundClaimLockTime > now ? blockchainData.createdAt + refundClaimLockTime - now : BigInt(0);
        setTimeUntilClaim(timeRemaining);
      }
    };

    updateTimeUntilClaim();
    const interval = setInterval(updateTimeUntilClaim, 1000);
    return () => clearInterval(interval);
  }, [blockchainData?.createdAt, refundClaimLockTime ]);


  // Fetch claim lock time from contract
  const { data: playerGameEthBalance } = useReadContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'playerGameEthBalance',
    args: [tokenAddress, address as `0x${string}`],
    query: {
      enabled: !!tokenAddress && isOpen && !!address,
    },
  });

  const isClaimLocked = Boolean(timeUntilClaim && timeUntilClaim > BigInt(0));

  // Simulate the claimRewards transaction
  const { data: simulateClaimRefund, error: simulateClaimError } = useSimulateContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'claimRefund',
    args: [tokenAddress],
    query: {
      enabled: !!address && !isClaimLocked && isOpen,
    },
  });

  const handleTransactionClose = () => {
    setTxStatus('idle');
    setTxHash(undefined);
    setError(null);
  };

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


  const handleClaimRefund = async () => {
    if (!address) {
      setError('Please connect your wallet first');
      return;
    }

    if (isClaimLocked) {
      setError('Claim is still locked');
      return;
    }

    if (!simulateClaimRefund?.request) {
      setError('Transaction cannot be prepared. Please try again.');
      return;
    }

    try {
      setTxStatus('pending');
      setError(null);

      const hash = await writeContractAsync(simulateClaimRefund.request);
      setTxHash(hash);
      setTxStatus('confirming');
    } catch (error) {
      console.error('Failed to claim refund:', error);
      setError(error instanceof Error ? error.message : 'Failed to claim refund. Please try again.');
      setTxStatus('error');
    }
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
          <h2>Claim Refund</h2>
          <p>Review your refund below.</p>

          <div className={styles.rewardsSummary}>
            <div className={styles.summaryRow}>
              <span className={styles.label}>Refund Amount:</span>
              <span className={styles.value}>{formatEther(playerGameEthBalance ?? BigInt(0))} BERA</span>
            </div>
            <div className={styles.divider}></div>
          </div>

          <div className={styles.buttonGroup}>
            <Button
              fullWidth
              onClick={handleClaimRefund}
              disabled={isClaimLocked || !simulateClaimRefund?.request || txStatus === 'pending'}
            >
              {txStatus === 'pending'
              ? 'Claiming...'
              : isClaimLocked
              ? `Claim Refund Locked (${formatSeconds(timeUntilClaim)})`
              : 'Claim Refund'}
            </Button>
          </div>
        </div>
      </Modal>
      <TransactionModal
        isOpen={txStatus !== 'idle'}
        onClose={handleTransactionClose}
        status={txStatus === 'idle' ? 'pending' : txStatus}
        txHash={txHash}
        title={"Claim Refund"}
        description={`Successfully claimed refund!`}
        error={error || undefined}
        onSuccess={handleTransactionSuccess}
      />
    </>
  )
}